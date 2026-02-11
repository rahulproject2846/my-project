import express from 'express';
import mongoose from 'mongoose';
import Transaction from '../models/Transaction.js';
import User from '../models/User.js';
import Gateway from '../models/Gateway.js';
import ExchangePair from '../models/ExchangePair.js';
import Testimonial from '../models/Testimonial.js'; // <-- নতুন ইম্পোর্ট
import auth from '../middleware/authMiddleware.js';
import { checkPermission } from '../middleware/permissionMiddleware.js';
import { PERMISSIONS } from '../config/permissions.js';
import { createAuditLog } from '../middleware/auditMiddleware.js';

const router = express.Router();

// --- Helper ফাংশন: ট্রানজেকশন সামারি পুনরায় গণনা করার জন্য ---
const recalculateUserTransactionSummary = async (userId) => {
    if (!userId) return;
    try {
        const stats = await Transaction.aggregate([
            { $match: { user: userId } },
            {
                $group: {
                    _id: '$user',
                    total_transactions: { $sum: 1 },
                    completed_transactions: {
                        $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] }
                    },
                }
            }
        ]);

        if (stats.length > 0) {
            const { total_transactions, completed_transactions } = stats[0];
            const success_rate = total_transactions > 0 ? (completed_transactions / total_transactions) * 100 : 100;

            await User.findByIdAndUpdate(userId, {
                'transaction_summary.total_transactions': total_transactions,
                'transaction_summary.success_rate': success_rate,
            }, { new: true, upsert: true });

            console.log(`User ${userId} transaction summary updated successfully.`);
        } else {
            await User.findByIdAndUpdate(userId, {
                'transaction_summary.total_transactions': 0,
                'transaction_summary.success_rate': 100,
            }, { new: true, upsert: true });
            console.log(`User ${userId} has no transactions, summary reset.`);
        }
    } catch (error) {
        console.error(`Error recalculating user transaction summary for ${userId}:`, error);
    }
};

// =========================================================================
// PUBLIC & USER-SPECIFIC ROUTES
// =========================================================================

router.get('/public/latest', async (req, res, next) => {
    try {
        const latestTransactions = await Transaction.find({
            from_gateway: { $ne: null },
            to_gateway: { $ne: null }
        })
        .sort({ createdAt: -1 })
        .limit(10)
        .populate('user', 'username')
        .populate('from_gateway', 'symbol name image_url')
        .populate('to_gateway', 'symbol name image_url')
        .lean();
        res.status(200).json(latestTransactions);
    } catch (error) {
        console.error("CRITICAL ERROR in /api/transactions/public/latest:", error);
        next(error);
    }
});

router.get('/my-history', auth, async (req, res, next) => {
    try {
        const userTransactions = await Transaction.find({ user: req.user.id })
            .sort({ createdAt: -1 })
            .populate('from_gateway', 'symbol name image_url')
            .populate('to_gateway', 'symbol name image_url')
            .lean();
        res.status(200).json(userTransactions);
    } catch (error) {
        console.error("Error fetching user transaction history:", error);
        next(error);
    }
});

// --- নতুন যুক্ত করা রুট ---
router.get('/my-eligible-testimonials', auth, async (req, res, next) => {
    try {
        const givenTestimonials = await Testimonial.find({ user: req.user.id }).select('exchange_id').lean();
        const submittedTxIds = givenTestimonials.map(t => t.exchange_id);
        const eligibleTransactions = await Transaction.find({
            user: req.user.id,
            status: 'completed',
            _id: { $nin: submittedTxIds }
        })
        .sort({ createdAt: -1 })
        .limit(10)
        .select('exchange_id createdAt')
        .lean();
        res.status(200).json(eligibleTransactions);
    } catch (error) {
        console.error("Error fetching eligible transactions for testimonials:", error);
        next(error);
    }
});

router.post('/', auth.optional, async (req, res, next) => {
    try {
        const { from_gateway_id, to_gateway_id, amount_sent, userReceiveAccount, countryCode, userActiveNumber, userTransactionId } = req.body;
        if (!from_gateway_id || !to_gateway_id || amount_sent === undefined || !userReceiveAccount || !userActiveNumber || !userTransactionId) {
            return res.status(400).json({ message: "Incomplete transaction data provided." });
        }
        
        const fromGateway = await Gateway.findById(from_gateway_id);
        const toGateway = await Gateway.findById(to_gateway_id);
        if (!fromGateway || !toGateway) return res.status(404).json({ message: "Gateway not found." });

        const pairInfo = await ExchangePair.findOne({ from_gateway: from_gateway_id, to_gateway: to_gateway_id, is_active: true });
        if (!pairInfo) return res.status(400).json({ message: `This exchange pair is currently unavailable.` });

        const sendAmount = parseFloat(amount_sent);
        if (isNaN(sendAmount) || sendAmount <= 0) {
            return res.status(400).json({ message: "Please enter a valid, positive amount." });
        }
        
        const commission = sendAmount * ((pairInfo.commission_percentage || 0) / 100);
        const fixed_fee = pairInfo.fixed_fee || 0;
        const exchange_rate = pairInfo.exchange_rate || 0;
        const finalReceivedAmount = (sendAmount - fixed_fee - commission) * exchange_rate;
        const estimatedProfit = commission + fixed_fee;

        if (finalReceivedAmount <= 0) return res.status(400).json({ message: `Amount is too low after fees.` });
        if (toGateway.reserve < finalReceivedAmount) return res.status(400).json({ message: `Insufficient reserve. Available: ${toGateway.reserve.toFixed(2)}` });
        
        const generateExchangeId = () => `CX-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;

        const newTransaction = new Transaction({
            exchange_id: generateExchangeId(),
            user: req.user ? req.user.id : null,
            from_gateway: from_gateway_id,
            to_gateway: to_gateway_id,
            amount_sent: sendAmount,
            amount_received: finalReceivedAmount,
            exchange_rate_at_transaction: exchange_rate,
            fees: { commission, fixed_fee },
            profit: estimatedProfit,
            user_provided_account_number: userReceiveAccount,
            user_provided_contact_number: `${countryCode}${userActiveNumber}`,
            user_provided_transaction_id: userTransactionId,
        });

        const savedTransaction = await newTransaction.save();
        
        if (savedTransaction.user) {
            recalculateUserTransactionSummary(savedTransaction.user);
        }

        if(req.io) {
            const populatedTx = await savedTransaction.populate(['user', 'from_gateway', 'to_gateway']);
            req.io.emit('new_transaction', populatedTx);
        }

        res.status(201).json({ transaction: savedTransaction });
    } catch (error) {
        if (error.name === 'ValidationError') {
            return res.status(400).json({ message: error.message });
        }
        next(error);
    }
});

router.get('/:exchangeId', async (req, res, next) => {
    try {
        const transaction = await Transaction.findOne({ exchange_id: req.params.exchangeId });
        if (!transaction) {
            return res.status(404).json({ message: 'Transaction with this ID not found.' });
        }
        res.status(200).json(transaction);
    } catch (error) {
        next(error);
    }
});

// =========================================================================
// ADMIN ROUTES
// =========================================================================

router.get('/admin/all-detailed', auth, checkPermission(PERMISSIONS.MANAGE_TRANSACTIONS), async (req, res, next) => {
    try {
        const { searchText, statusFilter, dateRangeStart, dateRangeEnd } = req.query;
        let query = {};
        if (searchText) {
            const searchRegex = new RegExp(searchText, 'i');
            const userIds = await User.find({ $or: [{ username: searchRegex }, { email: searchRegex }] }).select('_id');
            query.$or = [
                { exchange_id: searchRegex },
                { user_provided_account_number: searchRegex },
                { user: { $in: userIds.map(u => u._id) } }
            ];
        }
        if (statusFilter && statusFilter.length > 0) {
            query.status = { $in: statusFilter.split(',') };
        }
        if (dateRangeStart && dateRangeEnd) {
            query.createdAt = {
                $gte: new Date(dateRangeStart),
                $lte: new Date(new Date(dateRangeEnd).setHours(23, 59, 59, 999))
            };
        }
        const transactions = await Transaction.find(query)
            .populate({ path: 'user', select: 'username email profile account_status' }) 
            .populate({ path: 'from_gateway', select: 'name symbol commission_percentage fixed_fee image_url' })
            .populate({ path: 'to_gateway', select: 'name symbol image_url' })
            .populate('completedBy', 'username')
            .sort({ createdAt: -1 });
        res.status(200).json({ transactions });
    } catch (error) {
        next(error);
    }
});

router.put('/admin/:id/status', auth, checkPermission(PERMISSIONS.MANAGE_TRANSACTIONS), async (req, res, next) => {
    try {
        const { status } = req.body;
        const { id } = req.params;
        const originalTx = await Transaction.findById(id);
        if (!originalTx) {
            await createAuditLog({ /* ... */ });
            return res.status(404).json({ message: "Transaction not found."});
        }
        if (originalTx.status !== status) {
            const updatedTx = await Transaction.findByIdAndUpdate(id,
                { $set: { status, completedBy: req.user.id }, $push: { status_history: { status, changed_by: req.user.id, timestamp: new Date() } } },
                { new: true, runValidators: true }
            );
            if (updatedTx.user) {
                recalculateUserTransactionSummary(updatedTx.user);
            }
            await createAuditLog({ /* ... */ });
            res.json(updatedTx);
        } else {
            res.json(originalTx); 
        }
    } catch(error) { 
        console.error("Error updating transaction status:", error);
        next(error); 
    }
});

// PUT /admin/:id - এখন শুধুমাত্র নোট এবং অন্যান্য তথ্য আপডেট করবে
router.put('/admin/:id', auth, checkPermission(PERMISSIONS.MANAGE_TRANSACTIONS), async (req, res, next) => {
    try {
        const transactionId = req.params.id;
        const updatePayload = req.body; // status field এখানে আপডেট করা হবে না

        const originalTransaction = await Transaction.findById(transactionId);
        if (!originalTransaction) {
            await createAuditLog({
                actor: { id: req.user.id, username: req.user.username },
                action: 'TRANSACTION.UPDATE',
                status: 'FAILURE',
                target: { id: transactionId, type: 'Transaction', displayName: 'Unknown' },
                details: { message: `Failed to update transaction: Transaction ID ${transactionId} not found.` }
            });
            return res.status(404).json({ message: 'Transaction not found.' });
        }

        // শুধুমাত্র নির্দিষ্ট ফিল্ডগুলো আপডেট করার জন্য
        const allowedUpdates = ['admin_notes', 'user_notes', 'user_provided_account_number', 'user_provided_contact_number', 'user_provided_transaction_id'];
        const updateFields = {};
        for (const key of allowedUpdates) {
            if (updatePayload[key] !== undefined) {
                updateFields[key] = updatePayload[key];
            }
        }

        const updatedTransaction = await Transaction.findByIdAndUpdate(
            transactionId, 
            { $set: updateFields }, 
            { new: true, runValidators: true }
        ).populate('user', 'username');

        await createAuditLog({
            actor: { id: req.user.id, username: req.user.username },
            action: 'TRANSACTION.UPDATE',
            status: 'SUCCESS',
            target: { id: updatedTransaction._id, type: 'Transaction', displayName: updatedTransaction.exchange_id },
            details: { message: `Updated transaction ${updatedTransaction.exchange_id}.` }
        });

        if (req.io && updatedTransaction.user) {
            const userId = updatedTransaction.user._id.toString();
            req.io.to(userId).emit('new_notification', {
                title: `Transaction Update: ${updatedTransaction.exchange_id}`,
                message: `Your transaction details have been updated by admin.`,
                link: `/profile`
            });
        }
        
        res.status(200).json(updatedTransaction);
    } catch (error) {
        console.error("Error updating transaction:", error);
        next(error);
    }
});

// DELETE /admin/:id - অপরিবর্তিত, শুধুমাত্র Audit Log যোগ হবে
router.delete('/admin/:id', auth, checkPermission(PERMISSIONS.MANAGE_TRANSACTIONS), async (req, res, next) => {
    try {
        const transactionId = req.params.id;
        const deletedTransaction = await Transaction.findByIdAndDelete(transactionId);
        if (!deletedTransaction) {
            await createAuditLog({
                actor: { id: req.user.id, username: req.user.username },
                action: 'TRANSACTION.DELETE',
                status: 'FAILURE',
                target: { id: transactionId, type: 'Transaction', displayName: 'Unknown' },
                details: { message: `Failed to delete transaction: Transaction ID ${transactionId} not found.` }
            });
            return res.status(404).json({ message: 'Transaction not found.' });
        }
        await createAuditLog({
            actor: { id: req.user.id, username: req.user.username }, 
            action: 'TRANSACTION.DELETE',
            status: 'SUCCESS',
            target: { id: deletedTransaction._id, type: 'Transaction', displayName: deletedTransaction.exchange_id },
            details: { message: `Deleted transaction ${deletedTransaction.exchange_id}.` }
        });

        // ট্রানজেকশন ডিলিট করার পর ব্যবহারকারীর সামারি আপডেট করা
        if (deletedTransaction.user) {
            recalculateUserTransactionSummary(deletedTransaction.user);
        }

        res.status(200).json({ message: 'Transaction deleted successfully.' });
    } catch (error) { 
        console.error("Error deleting transaction:", error);
        next(error); 
    }
});

export default router;