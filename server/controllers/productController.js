const db = require('../config/db');

exports.getAllProducts = async (req, res) => {
    try {
        const [products] = await db.execute(`
            SELECT id, name, description, price, image 
            FROM products 
            ORDER BY created_at DESC
        `);
        
        res.json(products);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};
