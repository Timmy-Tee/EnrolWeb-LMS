const express = require("express");
const router = express.Router();
const { GetUserIdController } = require('../controllers/userController')


router.get('/userId', GetUserIdController)


module.exports = router