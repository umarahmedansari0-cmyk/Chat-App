import mongoose from "mongoose";

const userSchema = new mongoose.Schema({
    firstname:{type:String, required:true},
    lastname:{type:String, required:true},  
     email:{type:String, required:true ,unique:true},
    password:{type:String, required:true},
    createdon:{type:Date, default:Date.now},
})

export const usermodel = mongoose.model('Users' , userSchema)

const MessageSchema = new mongoose.Schema({
    from:{type:mongoose.Schema.Types.ObjectId,ref:'Users' ,required:true},
    to:{type:mongoose.Schema.Types.ObjectId ,ref :'Users', required:true},  
     message:{type:String, required:true},
    file:{type:String},
    createdon:{type:Date, default:Date.now},
})

export const Messagemodel = mongoose.model('Message' , MessageSchema)

const otpSchema = new mongoose.Schema({
    email:{type:String, required:true},
    otp:{type:String, required:true},  
    isUsed:{type:Boolean,required :true, Default:false},
    createdon:{type:Date, default:Date.now},
})

export const otpmodel = mongoose.model('Otps' , otpSchema)