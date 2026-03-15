const db = require('../config/db');

exports.createOrder = async (req, res) => {
    try {
        const { items, total } = req.body;
        const userId = req.user.userId;
        
        const [result] = await db.execute(
            'INSERT INTO orders (user_id, items, total, status) VALUES (?, ?, ?, ?)',
            [userId, JSON.stringify(items), total, 'pending']
        );
        
        res.status(201).json({
            message: 'Order created successfully',
            order: { id: result.insertId, items, total, status: 'pending' }
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.getUserOrders = async (req, res) => {
    try {
        const userId = req.user.userId;
        
        const [orders] = await db.execute(
            'SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC',
            [userId]
        );
        
        res.json(orders);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};
