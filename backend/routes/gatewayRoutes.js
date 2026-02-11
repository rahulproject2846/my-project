// backend/routes/gatewayRoutes.js (v4.3 - Public All Pairs Route)
import express from 'express';
import Gateway from '../models/Gateway.js';
import ExchangePair from '../models/ExchangePair.js';
import auth from '../middleware/authMiddleware.js';
import { checkPermission } from '../middleware/permissionMiddleware.js';
import { PERMISSIONS } from '../config/permissions.js';
import { createAuditLog } from '../middleware/auditMiddleware.js';
import mongoose from 'mongoose'; // mongoose ইম্পোর্ট করা হলো aggregation-এর জন্য

const router = express.Router();

// ==========================================================
// PUBLIC ROUTES
// ==========================================================
router.get('/public/gateways', async (req, res, next) => {
    try {
        const gateways = await Gateway.find()
            .populate('currency', 'name symbol type')
            // --- `our_account_details` এখান থেকে সরিয়ে দিন ---
            .select('name symbol type currency processing_time reserve max_reserve is_active is_public is_recommended priority image_url') // our_account_details বাদ দেওয়া হয়েছে
            .lean();

        res.status(200).json(gateways);
    } catch (error) {
        next(error);
    }
});

// --- নতুন: সমস্ত সক্রিয় পেয়ারের তথ্য আনার জন্য API রুট ---
router.get('/public/all-pairs', async (req, res, next) => {
    try {
        const activePairs = await ExchangePair.find({ is_active: true })
            // --- পরিবর্তন শুরু: শুধুমাত্র প্রয়োজনীয় ফিল্ড populate করা হচ্ছে ---
            .populate({
                path: 'from_gateway',
                select: 'symbol name _id' // শুধুমাত্র এই 필্ডগুলো আনা হচ্ছে
            })
            .populate({
                path: 'to_gateway',
                select: 'symbol name _id reserve' // রিজার্ভও আনা হচ্ছে
            })
            .lean();

        // --- চূড়ান্ত সমাধান: "ভাঙ্গা" বা অসম্পূর্ণ পেয়ারগুলোকে ফিল্টার করে বাদ দেওয়া ---
        const validPairs = activePairs.filter(pair => pair.from_gateway && pair.to_gateway);

        res.status(200).json(validPairs);
    } catch (error) {
        console.error("CRITICAL ERROR in /api/gateways/public/all-pairs:", error);
        next(error);
    }
});

router.post('/public/calculate', async (req, res, next) => {
    try {
        const { from_gateway_id, to_gateway_id, amount } = req.body;
        // console.log('\n--- CALCULATION START ---'); // Debug log
        // console.log('Received Payload:', req.body); // Debug log
        
        if (!from_gateway_id || !to_gateway_id || amount === undefined) {
            // console.warn('Missing required fields in payload.'); // Debug log
            return res.status(400).json({ message: "Missing required calculation data." });
        }

        const [fromGateway, toGateway] = await Promise.all([
            Gateway.findById(from_gateway_id).lean(),
            Gateway.findById(to_gateway_id).lean()
        ]);

        if (!fromGateway || !toGateway) {
            // console.warn('Gateway not found for provided IDs.'); // Debug log
            return res.status(404).json({ message: "Gateway not found." });
        }

        const pairInfo = await ExchangePair.findOne({ from_gateway: from_gateway_id, to_gateway: to_gateway_id, is_active: true }).lean();

        if (!pairInfo) {
            // console.warn(`Exchange pair not found or inactive for ${fromGateway.symbol} to ${toGateway.symbol}.`); // Debug log
            return res.status(400).json({ message: `Exchange from ${fromGateway.symbol} to ${toGateway.symbol} is unavailable.` });
        }

        // console.log('Pair Info from DB:', { // Debug log
        //     exchange_rate: pairInfo.exchange_rate,
        //     commission_percentage: pairInfo.commission_percentage,
        //     fixed_fee: pairInfo.fixed_fee
        // });

        const sendAmount = parseFloat(amount);
        const commission_percentage = parseFloat(pairInfo.commission_percentage || 0);
        const fixed_fee = parseFloat(pairInfo.fixed_fee || 0);
        
        const exchange_rate = parseFloat(pairInfo.exchange_rate || 0);

        // console.log('Parsed Numbers:', { sendAmount, commission_percentage, fixed_fee, exchange_rate }); // Debug log

        if (isNaN(sendAmount) || isNaN(commission_percentage) || isNaN(fixed_fee) || isNaN(exchange_rate) || sendAmount <= 0) {
            // console.error('CRITICAL ERROR: Invalid number detected or sendAmount is not positive!'); // Debug log
            return res.status(400).json({ message: "Please enter a valid, positive amount." });
        }

        const commissionAmount = sendAmount * (commission_percentage / 100);
        const amountAfterFees = sendAmount - fixed_fee - commissionAmount;
        const receivedAmount = amountAfterFees * exchange_rate;
        
        // console.log('Calculation Steps:', { commissionAmount, amountAfterFees, receivedAmount }); // Debug log

        if (receivedAmount <= 0) {
            // console.warn(`Amount too low. Final received amount: ${receivedAmount}`); // Debug log
            return res.status(400).json({ message: "Amount is too low to cover fees." });
        }
        
        if (toGateway.reserve < receivedAmount) {
            // console.warn(`Insufficient reserve for ${toGateway.symbol}. Available: ${toGateway.reserve.toFixed(2)}, Needed: ${receivedAmount.toFixed(2)}.`); // Debug log
            return res.status(400).json({ message: `Insufficient reserve for ${toGateway.symbol}. We have ${toGateway.reserve.toFixed(2)}.` });
        }
        
        // console.log('--- CALCULATION SUCCESS ---'); // Debug log
        res.status(200).json({ 
            received_amount: receivedAmount, 
            rate: exchange_rate, 
            from_gateway: fromGateway, 
            to_gateway: toGateway 
        });
        
    } catch (error) {
        console.error("--- CALCULATION CRASHED ---", error);
        next(error);
    }
});

// ==========================================================
// ADMIN ROUTES
// ==========================================================

// --- NEW: Live Liquidity Dashboard-এর জন্য API রুট ---
router.get('/admin/reserve-summary', auth, checkPermission(PERMISSIONS.GATEWAYS.VIEW), async (req, res, next) => {
    console.log("Attempting to fetch reserve summary..."); // Debug log to confirm route hit
    try {
        const summary = await Gateway.aggregate([
            { $match: { is_active: true } },
            { $group: {
                _id: '$currency', // এখানে currency ObjectId
                totalReserve: { $sum: '$reserve' },
                gateways: { $push: { name: '$name', symbol: '$symbol', reserve: '$reserve', low_reserve_threshold: '$low_reserve_threshold' } }
            }},
            { $lookup: { // Currency মডেল থেকে নাম পপুলেট করা
                from: 'currencies', // currencies কালেকশনের নাম
                localField: '_id',
                foreignField: '_id',
                as: 'currencyInfo'
            }},
            { $unwind: '$currencyInfo' }, // lookup থেকে আসা অ্যারেটিকে অবজেক্টে পরিণত করা
            { $project: { // প্রয়োজনীয় ফিল্ডগুলো প্রজেক্ট করা
                _id: 0,
                currencyCode: '$currencyInfo.code',
                currencyName: '$currencyInfo.name',
                totalReserve: 1,
                gateways: 1
            }}
        ]);
        console.log("Reserve summary fetched successfully:", summary); // Debug log for success
        res.json(summary);
    } catch (error) { 
        console.error("Error fetching reserve summary:", error);
        next(error); 
    }
});


router.get(
    '/admin/all-gateways', 
    auth, 
    checkPermission(PERMISSIONS.GATEWAYS.VIEW),
    async (req, res, next) => {
        try {
            const gateways = await Gateway.find().sort({ priority: 1 }); // priority অনুযায়ী সর্ট করা হচ্ছে
            res.status(200).json(gateways);
        } catch (error) {
            next(error);
        }
    }
);

router.post(
    '/admin/gateways', 
    auth, 
    checkPermission(PERMISSIONS.GATEWAYS.CREATE),
    async (req, res, next) => {
        try {
            const newGateway = new Gateway(req.body);
            await newGateway.save();

            // Audit Log
            await createAuditLog({
                actor: { id: req.user.id, username: req.user.username }, 
                action: 'GATEWAY.CREATE',
                status: 'SUCCESS',
                target: { id: newGateway._id, type: 'Gateway', displayName: newGateway.name },
                details: { message: `Created new gateway: ${newGateway.name}` }
            });

            res.status(201).json(newGateway);
        } catch (error) {
            if (error.code === 11000) {
                await createAuditLog({
                    actor: { id: req.user.id, username: req.user.username }, 
                    action: 'GATEWAY.CREATE',
                    status: 'FAILURE',
                    details: { message: `Failed to create gateway (duplicate symbol): ${req.body.symbol}` }
                });
                return res.status(400).json({ message: 'This symbol already exists.' });
            }
            next(error);
        }
    }
);

router.put(
    '/admin/gateways/:id',
    auth,
    checkPermission(PERMISSIONS.GATEWAYS.UPDATE),
    async (req, res, next) => {
        try {
            const updatedGateway = await Gateway.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
            if (!updatedGateway) {
                await createAuditLog({
                    actor: { id: req.user.id, username: req.user.username }, 
                    action: 'GATEWAY.UPDATE',
                    status: 'FAILURE',
                    target: { id: req.params.id, type: 'Gateway', displayName: 'Unknown' },
                    details: { message: `Failed to update gateway: Gateway ID ${req.params.id} not found.` }
                });
                return res.status(404).json({ message: 'Gateway not found.' }); // Fixed typo
            }

            // Audit Log
            await createAuditLog({
                actor: { id: req.user.id, username: req.user.username }, 
                action: 'GATEWAY.UPDATE',
                status: 'SUCCESS',
                target: { id: updatedGateway._id, type: 'Gateway', displayName: updatedGateway.name },
                details: { message: `Updated gateway: ${updatedGateway.name}` }
            });

            res.status(200).json(updatedGateway);
        } catch (error) { 
            next(error); 
        }
    }
);

router.delete(
    '/admin/gateways/:id',
    auth,
    checkPermission(PERMISSIONS.GATEWAYS.DELETE),
    async (req, res, next) => {
        try {
            const deletedGateway = await Gateway.findByIdAndDelete(req.params.id);
            if (!deletedGateway) {
                await createAuditLog({
                    actor: { id: req.user.id, username: req.user.username }, 
                    action: 'GATEWAY.DELETE',
                    status: 'FAILURE',
                    target: { id: req.params.id, type: 'Gateway', displayName: 'Unknown' },
                    details: { message: `Failed to delete gateway: Gateway ID ${req.params.id} not found.` }
                });
                return res.status(404).json({ message: 'Gateway not found.' });
            }
            
            // এই গেটওয়ের সাথে যুক্ত সমস্ত পেয়ারও ডিলিট করা হচ্ছে
            await ExchangePair.deleteMany({ $or: [{ from_gateway: req.params.id }, { to_gateway: req.params.id }] });

            await createAuditLog({
                actor: { id: req.user.id, username: req.user.username }, 
                action: 'GATEWAY.DELETE',
                status: 'SUCCESS',
                target: { id: req.params.id, type: 'Gateway', displayName: deletedGateway.name },
                details: { message: `Deleted gateway ${deletedGateway.name} and its associated pairs.` }
            });

            res.status(200).json({ message: 'Gateway and associated pairs deleted.' });
        } catch (error) { 
            next(error); 
        }
    }
);

router.post('/admin/update-priorities', auth, checkPermission(PERMISSIONS.GATEWAYS.UPDATE), async (req, res, next) => {
    try {
        const { priorities } = req.body;
        if (!Array.isArray(priorities) || priorities.some(p => !p.id || typeof p.priority !== 'number')) {
            await createAuditLog({
                actor: { id: req.user.id, username: req.user.username }, 
                action: 'GATEWAY.ORDER.UPDATE',
                status: 'FAILURE',
                details: { message: `Failed to reorder gateways: Invalid data provided.` }
            });
            return res.status(400).json({ message: 'Invalid priorities data provided.' });
        }
        const updatePromises = priorities.map(({ id, priority }) =>
            Gateway.findByIdAndUpdate(id, { priority }, { new: true })
        );
        await Promise.all(updatePromises);

        await createAuditLog({ 
            actor: { id: req.user.id, username: req.user.username }, 
            action: 'GATEWAY.ORDER.UPDATE', 
            status: 'SUCCESS',
            details: { message: `Reordered gateways.` } 
        });
        res.status(200).json({ message: 'Gateway priorities updated successfully.' });
    } catch (error) {
        console.error("Error updating gateway priorities:", error);
        next(error);
    }
});

router.post('/admin/gateways/:id/:action', auth, checkPermission(PERMISSIONS.GATEWAYS.UPDATE), async (req, res, next) => {
    try {
        const { id, action } = req.params;
        let isActive;
        if (action === 'suspend') {
            isActive = false;
        } else if (action === 'resume') {
            isActive = true;
        } else {
            await createAuditLog({
                actor: { id: req.user.id, username: req.user.username }, 
                action: 'GATEWAY.TOGGLE_STATUS',
                status: 'FAILURE',
                target: { id: id, type: 'Gateway', displayName: 'Unknown' },
                details: { message: `Invalid action "${action}" for gateway ID ${id}.` }
            });
            return res.status(400).json({ message: 'Invalid action specified. Must be "suspend" or "resume".' });
        }

        const updatedGateway = await Gateway.findByIdAndUpdate(id, { is_active: isActive }, { new: true });
        if (!updatedGateway) {
            await createAuditLog({
                actor: { id: req.user.id, username: req.user.username }, 
                action: 'GATEWAY.TOGGLE_STATUS',
                status: 'FAILURE',
                target: { id: id, type: 'Gateway', displayName: 'Unknown' },
                details: { message: `Failed to toggle gateway status: Gateway ID ${id} not found.` }
            });
            return res.status(404).json({ message: 'Gateway not found.' });
        }

        // Deactivate/activate pairs that use this gateway
        await ExchangePair.updateMany({ $or: [{ from_gateway: id }, { to_gateway: id }] }, { is_active: isActive });

        await createAuditLog({
            actor: { id: req.user.id, username: req.user.username }, 
            action: 'GATEWAY.TOGGLE_STATUS',
            status: 'SUCCESS',
            target: { id: updatedGateway._id, type: 'Gateway', displayName: updatedGateway.name },
            details: { message: `Gateway ${updatedGateway.name} and its associated pairs have been ${action}ed.` }
        });

        res.status(200).json({ message: `Gateway ${updatedGateway.name} and its associated pairs have been ${action}ed.`, gateway: updatedGateway });
    } catch (error) {
        console.error("Error toggling gateway status:", error);
        next(error);
    }
});


// --- Exchange Pair Management (Admin) ---
router.get('/admin/all-pairs', auth, checkPermission(PERMISSIONS.PAIRS.VIEW), async (req, res, next) => {
    try {
        const pairs = await ExchangePair.find()
            .populate('from_gateway', 'name symbol image_url')
            .populate('to_gateway', 'name symbol image_url');
        res.status(200).json(pairs);
    } catch (error) {
        next(error);
    }
});

router.post('/admin/pairs', auth, checkPermission(PERMISSIONS.PAIRS.CREATE), async (req, res, next) => {
    try {
        const { from_gateway, to_gateway, create_reverse, ...rest } = req.body; // create_reverse নেওয়া হলো

        // Intelligent Cloning লজিক
        if (create_reverse) {
            const { exchange_rate } = rest;
            const reverseRate = exchange_rate > 0 ? 1 / exchange_rate : 0;

            const pair1 = new ExchangePair({ ...rest, from_gateway, to_gateway, exchange_rate, last_updated_by: req.user.id });
            const pair2 = new ExchangePair({ 
                ...rest, 
                from_gateway: to_gateway, 
                to_gateway: from_gateway, 
                exchange_rate: reverseRate, 
                last_updated_by: req.user.id 
            });

            const [savedPair1, savedPair2] = await Promise.all([pair1.save(), pair2.save()]);

            await createAuditLog({
                actor: { id: req.user.id, username: req.user.username }, 
                action: 'PAIR.CREATE_REVERSE',
                status: 'SUCCESS',
                target: { id: savedPair1._id, type: 'ExchangePair', displayName: `${from_gateway} to ${to_gateway} (and reverse)` },
                details: { message: `Created new exchange pair (${from_gateway} to ${to_gateway}) and its reverse.` }
            });
            return res.status(201).json([savedPair1, savedPair2]);
        }

        // পুরোনো লজিক: যদি create_reverse না থাকে
        const existingPair = await ExchangePair.findOne({ from_gateway, to_gateway });
        if (existingPair) {
            await createAuditLog({
                actor: { id: req.user.id, username: req.user.username }, 
                action: 'PAIR.CREATE',
                status: 'FAILURE',
                details: { message: `Failed to create pair: Pair from ${from_gateway} to ${to_gateway} already exists.` }
            });
            return res.status(400).json({ message: 'This exchange pair already exists.' });
        }
        
        const newPair = new ExchangePair({ ...req.body, last_updated_by: req.user.id });
        await newPair.save();

        await createAuditLog({
            actor: { id: req.user.id, username: req.user.username }, 
            action: 'PAIR.CREATE',
            status: 'SUCCESS',
            target: { id: newPair._id, type: 'ExchangePair', displayName: `${newPair.from_gateway} to ${newPair.to_gateway}` },
            details: { message: `Created new exchange pair from ${newPair.from_gateway} to ${newPair.to_gateway}.` }
        });
        
        res.status(201).json(newPair);
    } catch (error) {
        next(error);
    }
});

router.put('/admin/pairs/:id', auth, checkPermission(PERMISSIONS.PAIRS.UPDATE), async (req, res, next) => {
    try {
        const updatedPair = await ExchangePair.findByIdAndUpdate(req.params.id, { ...req.body, last_updated_by: req.user.id }, { new: true });
        if (!updatedPair) {
            await createAuditLog({
                actor: { id: req.user.id, username: req.user.username }, 
                action: 'PAIR.UPDATE',
                status: 'FAILURE',
                target: { id: req.params.id, type: 'ExchangePair', displayName: 'Unknown' },
                details: { message: `Failed to update pair: Pair ID ${req.params.id} not found.` }
            });
            return res.status(404).json({ message: 'Exchange pair not found.' });
        }

        await createAuditLog({
            actor: { id: req.user.id, username: req.user.username }, 
            action: 'PAIR.UPDATE',
            status: 'SUCCESS',
            target: { id: updatedPair._id, type: 'ExchangePair', displayName: `${updatedPair.from_gateway} to ${updatedPair.to_gateway}` },
            details: { message: `Updated exchange pair from ${updatedPair.from_gateway} to ${updatedPair.to_gateway}.` }
        });

        res.status(200).json(updatedPair);
    } catch (error) {
        next(error);
    }
});

router.delete('/admin/pairs/:id', auth, checkPermission(PERMISSIONS.PAIRS.DELETE), async (req, res, next) => {
    try {
        const deletedPair = await ExchangePair.findByIdAndDelete(req.params.id);
        if (!deletedPair) {
            await createAuditLog({
                actor: { id: req.user.id, username: req.user.username }, 
                action: 'PAIR.DELETE',
                status: 'FAILURE',
                target: { id: req.params.id, type: 'ExchangePair', displayName: 'Unknown' },
                details: { message: `Failed to delete pair: Pair ID ${req.params.id} not found.` }
            });
            return res.status(404).json({ message: 'Exchange pair not found.' });
        }

        await createAuditLog({
            actor: { id: req.user.id, username: req.user.username }, 
            action: 'PAIR.DELETE',
            status: 'SUCCESS',
            target: { id: deletedPair._id, type: 'ExchangePair', displayName: `${deletedPair.from_gateway} to ${deletedPair.to_gateway}` },
            details: { message: `Deleted exchange pair from ${deletedPair.from_gateway} to ${deletedPair.to_gateway}.` }
        });

        res.status(200).json({ message: 'Exchange pair deleted successfully.' });
    } catch (error) {
        next(error);
    }
});

export default router;
