import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

const userSchema = new mongoose.Schema({
    username: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true,
        index: true
    },
    email: {
        type: String,
        required: true,
        unique: true,
        lowecase: true,
        trim: true,
    },
    fullName: {
        type: String,
        required: true,
        trim: true,
        index: true
    },
    avatar: {
        type: String, // cloudinary url
        required: true,
    },
    avatarPublicId:{
        type:String,
        required:true
    },
    coverImage: {
        type: String, // cloudinary url
    },
    coverImagePublicId:{
        type:String,
    },
    watchHistory: [
        {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Video"
        }
    ],
    password: {
        type: String,
        required: [true, 'Password is required'],
        select:false
    },
    refreshToken: {
        type: String,
        select:false
    }

},
    {
        timestamps: true
    });

userSchema.pre("save",async function(){
    if(!this.isModified("password")) return null;

    return this.password=await bcrypt.hash(this.password,10)
})

userSchema.methods.IsValidPassword= async function(password) {

    return await bcrypt.compare(password,this.password)
    
}

userSchema.methods.generateAccessToken=function(){
    return jwt.sign(
         {
            _id: this._id,
            email: this.email,
            username: this.username,
            fullName: this.fullName
        },
        process.env.ACCESS_TOKEN_SECRET,
        {
            expiresIn: process.env.ACCESS_TOKEN_EXPIRY
        }
    )
}

userSchema.methods.generateRefreshToken = function(){
    return jwt.sign(
        {
            _id: this._id,
            
        },
        process.env.REFRESH_TOKEN_SECRET,
        {
            expiresIn: process.env.REFRESH_TOKEN_EXPIRY
        }
    )
}


export const User = mongoose.model("User", userSchema);