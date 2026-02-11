// routes/exchangeRateRoutes.js (FINAL & COMPLETE VERSION)

const express = require('express');
const router = express.Router();
const ExchangeRate = require('../models/ExchangeRate');
const Currency = require('../models/Currency');
const auth = require('../middleware/authMiddleware');
const authorizeAdmin = require('../middleware/adminMiddleware');

// =================================================================
// --- অ্যাডমিন প্যানেলের জন্য সুরক্ষিত API রুট ---
// =================================================================

// GET: সব বিনিময় হার আনুন
router.get('/admin/all', auth, authorizeAdmin, async (req, res, next) => {
    try {
        const rates = await ExchangeRate.find()
            .populate('from_currency', 'name symbol image_url')
            .populate('to_currency', 'name symbol image_url')
            .sort({ createdAt: -1 });
        res.status(200).json(rates);
    } catch (error) {
        next(error);
    }
});

// POST: নতুন বিনিময় হার যোগ করুন
router.post('/admin', auth, authorizeAdmin, async (req, res, next) => {
    try {
        const { from_currency, to_currency } = req.body;

        // ম্যানুয়ালি চেক করুন এই জোড়াটি ইতোমধ্যে বিদ্যমান কিনা
        const existingRate = await ExchangeRate.findOne({ from_currency, to_currency });
        if (existingRate) {
            return res.status(400).json({ message: 'এই বিনিময় জোড়া ইতোমধ্যে বিদ্যমান।' });
        }

        const newRate = new ExchangeRate({
            ...req.body,
            last_updated_by: req.user.id
        });
        await newRate.save();
        res.status(201).json(newRate);
    } catch (error) {
        next(error);
    }
});

// PUT: একটি বিনিময় হার আপডেট করুন
router.put('/admin/:id', auth, authorizeAdmin, async (req, res, next) => {
    try {
        const updatedRate = await ExchangeRate.findByIdAndUpdate(
            req.params.id,
            { ...req.body, last_updated_by: req.user.id },
            { new: true, runValidators: true }
        );
        if (!updatedRate) {
            return res.status(404).json({ message: 'বিনিময় হার খুঁজে পাওয়া যায়নি।' });
        }
        res.status(200).json(updatedRate);
    } catch (error) {
        next(error);
    }
});

// DELETE: একটি বিনিময় হার ডিলিট করুন
router.delete('/admin/:id', auth, authorizeAdmin, async (req, res, next) => {
    try {
        const deletedRate = await ExchangeRate.findByIdAndDelete(req.params.id);
        if (!deletedRate) {
            return res.status(404).json({ message: 'বিনিময় হার খুঁজে পাওয়া যায়নি।' });
        }
        res.status(200).json({ message: 'বিনিময় হার সফলভাবে ডিলিট করা হয়েছে।' });
    } catch (error) {
        next(error);
    }
});

// =================================================================
// --- পাবলিক API রুট (আপনার প্রধান ওয়েবসাইটের জন্য) ---
// =================================================================

// POST: বিনিময়ের পরিমাণ গণনা করুন
router.post('/calculate', async (req, res, next) => {
    try {
        const { from_currency_symbol, to_currency_symbol, amount } = req.body;

        if (!from_currency_symbol || !to_currency_symbol || (amount === undefined)) {
            return res.status(400).json({ message: "প্রয়োজনীয় তথ্য অনুপস্থিত।" });
        }
        
        const fromCurrency = await Currency.findOne({ symbol: from_currency_symbol.toUpperCase() });
        const toCurrency = await Currency.findOne({ symbol: to_currency_symbol.toUpperCase() });
        if (!fromCurrency || !toCurrency) {
            return res.status(404).json({ message: "মুদ্রা পাওয়া যায়নি।" });
        }

        const rateInfo = await ExchangeRate.findOne({ from_currency: fromCurrency._id, to_currency: toCurrency._id, is_active: true });
        if (!rateInfo) {
            return res.status(404).json({ message: `এই মুহূর্তে ${from_currency_symbol} থেকে ${to_currency_symbol} বিনিময় সম্ভব নয়।` });
        }
        
        const sendAmount = parseFloat(amount);
        const commission = sendAmount * (rateInfo.commission_percentage / 100);
        const amountAfterCommission = sendAmount - commission;
        let receivedAmount = amountAfterCommission * rateInfo.base_rate;
        
        if (toCurrency.reserve_amount < receivedAmount) {
            return res.status(400).json({ message: `দুঃখিত, আমাদের কাছে পর্যাপ্ত ${toCurrency.symbol} রিজার্ভ নেই।` });
        }
        
        res.status(200).json({
            received_amount: receivedAmount,
            rate: rateInfo.base_rate,
            from_currency: fromCurrency,
            to_currency: toCurrency
        });
    } catch (error) {
        next(error);
    }
});

module.exports = router;