let userModel = require("../schemas/users");
let bcrypt = require('bcrypt')
let jwt = require('jsonwebtoken')
let fs = require('fs')
let XLSX = require('xlsx');
let crypto = require('crypto');
let { sendMail } = require('../utils/sendMail');
let mongoose = require('mongoose');

module.exports = {
    // ... (Giữ nguyên các hàm cũ bên dưới)
    CreateAnUser: async function (username, password, email, role, session, fullName, avatarUrl, status, loginCount) {
        let newItem = new userModel({ username, password, email, fullName, avatarUrl, status, role, loginCount });
        await newItem.save({ session });
        return newItem;
    },
    GetAllUser: async function () { return await userModel.find({ isDeleted: false }) },
    GetUserById: async function (id) { try { return await userModel.findOne({ isDeleted: false, _id: id }).populate('role') } catch (error) { return false; } },
    GetUserByEmail: async function (email) { try { return await userModel.findOne({ isDeleted: false, email: email }) } catch (error) { return false; } },
    QueryLogin: async function (username, password) {
        let user = await userModel.findOne({ username, isDeleted: false });
        if (user && bcrypt.compareSync(password, user.password)) {
            return jwt.sign({ id: user.id }, 'secret', { expiresIn: '1d' });
        }
        return false;
    },

    // --- HÀM IMPORT EXCEL BẢN "BẤT TỬ" (BỎ QUA TRÙNG LẶP) ---
    ImportUserFromExcel: async function (req, res) {
        try {
            let UserModel = mongoose.model("user");
            let RoleModel = mongoose.model("role");
            let defaultRole = await RoleModel.findOne(); 
            if (!defaultRole) {
                defaultRole = new RoleModel({ name: "user" });
                await defaultRole.save();
            }

            if (!req.file) return res.status(400).send({ message: "Thiếu file Excel!" });

            const workbook = XLSX.readFile(req.file.path);
            const data = XLSX.utils.sheet_to_json(workbook.Sheets[workbook.SheetNames[0]]);

            let successCount = 0;
            let skipCount = 0;

            for (let item of data) {
                let username = item.username || item.Username;
                let email = item.email || item.Email;

                if (username && email) {
                    // KIỂM TRA TRÙNG: Nếu đã có username hoặc email này rồi thì BỎ QUA
                    let checkExist = await UserModel.findOne({ 
                        $or: [{ username: username }, { email: email }] 
                    });

                    if (checkExist) {
                        skipCount++;
                        continue; // Nhảy sang người tiếp theo luôn, không lưu nữa
                    }

                    let randomPassword = crypto.randomBytes(8).toString('hex');
                    let newItem = new UserModel({
                        username: username,
                        password: randomPassword,
                        email: email,
                        role: defaultRole._id,
                        fullName: username,
                        status: true
                    });

                    await newItem.save();
                    successCount++;

                    // Gửi mail (Nếu lỗi gửi mail thì vẫn tiếp tục chạy database)
                    try {
                        await sendMail(email, "Tài khoản mới", `Mật khẩu: ${randomPassword}`);
                    } catch (e) { console.log("Lỗi gửi mail cho: " + email); }
                }
            }

            if (fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);

            res.send({ 
                message: `Import hoàn tất! Thành công: ${successCount}, Bỏ qua (trùng): ${skipCount}` 
            });

        } catch (err) {
            res.status(500).send({ message: "Lỗi hệ thống: " + err.message });
        }
    }
}