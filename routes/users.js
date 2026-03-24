var express = require("express");
var router = express.Router();
let bcrypt = require('bcrypt')
let userModel = require("../schemas/users");
let { validatedResult, CreateAnUserValidator, ModifyAnUserValidator } = require('../utils/validator')
let userController = require('../controllers/users')
let { CheckLogin, checkRole } = require('../utils/authHandler')

// ---> BẠN PHẢI THÊM DÒNG NÀY ĐỂ KHÔNG BỊ LỖI <---
let { uploadExcel } = require('../utils/uploadHandler'); 


router.get("/", CheckLogin, checkRole("ADMIN","MODERATOR"), async function (req, res, next) {//ADMIN
  let users = await userController.GetAllUser()
  res.send(users);
});

// ... (Các route get, post, put, delete cũ của bạn giữ nguyên) ...

// ---> BẠN PHẢI THÊM ROUTE NÀY Ở GẦN CUỐI, TRƯỚC DÒNG module.exports <---
router.post("/import-excel", uploadExcel.single('file'), userController.ImportUserFromExcel);

module.exports = router;