const nodemailer = require("nodemailer");

const transporter = nodemailer.createTransport({
    host: "sandbox.smtp.mailtrap.io",
    port: 2525,
    secure: false, 
    auth: {
        user: "ce249e1c5d8ea1", // Đã đúng 100%
        pass: "00e52e609daf3a" // Sửa lại dòng này nhé
    },
});

module.exports = {
    sendMail: async function (to, subject, content) {
        await transporter.sendMail({
            from: 'admin@hutech-assignment.com',
            to: to,
            subject: subject,
            text: content, 
            html: `<b>${content}</b>`, 
        })
    }
}