const db = require('../config/db');

exports.getUserStats = async (req, res) => {
    try {
        const userId = req.user.userId;
        
        const [orders] = await db.execute(
            'SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC',
            [userId]
        );
        
        const stats = {
            totalOrders: orders.length,
            totalSpent: orders.reduce((sum, order) => sum + parseFloat(order.total), 0),
            avgOrderValue: orders.length > 0 ? 
                (orders.reduce((sum, order) => sum + parseFloat(order.total), 0) / orders.length).toFixed(2) : 0
        };
        
        res.json(stats);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};
