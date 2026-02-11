const bcrypt = require('bcryptjs');

// আপনি যে নতুন পাসওয়ার্ডটি সেট করতে চান, তা এখানে পরিষ্কারভাবে লিখুন
const newPassword = 'SuperAdminPassword!2025'; 

const salt = bcrypt.genSaltSync(10);
const hash = bcrypt.hashSync(newPassword, salt);

console.log('--- কপি করুন ---');
console.log(hash);
console.log('--- কপি করুন ---');