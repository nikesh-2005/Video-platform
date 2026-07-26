import { User } from "../models/user.model.js";
import { asyncHandler } from "../utils/asyncHandler.js"
import { Apierror } from "../utils/errorApi.js";
import { Apiresponse } from "../utils/resposeApi.js";
import { uploadFileOnCloudinary,DeleteFileOnCloudinary } from "../utils/cloudinary.js";
import { Subscription } from "../models/subscription.model.js";
import { Like } from "../models/like.model.js";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";

const generateTokens = async (user) => {
    try {
        const refreshToken = await user.generateRefreshToken();
        const accessToken = await user.generateAccessToken()
        user.refreshToken = refreshToken;
        await user.save();
        console.log(user)
        return { refreshToken, accessToken }
    } catch (error) {
        console.log(error)

        throw new Apierror(500,"Sorry could not login due to intenal error");
    }
}

const registerUser = asyncHandler(async (req, res) => {

    const { username, fullName, email, password } = req.body;

    if ([fullName, email, username, password].some((field) => field?.trim() === "")) {
        throw new Apierror(400, "All fields are required")
    }
    const isUserExist = await User.findOne({
        $or: [{ username }, { email }]
    })

    if (isUserExist) {
        throw new Apierror(409, "username or email already exists")
    }
    if (!req.files || !Array.isArray(req.files.avatar) || !(req.files.avatar.length > 0)) {
        throw new Apierror(400, "Avatar image is required")
    }

    const avatarLocalPath = req.files.avatar[0].path;

    let coverImage;
    let notes;

    if (req.files && Array.isArray(req.files.coverImage) && req.files.coverImage.length > 0) {
        const coverImageLocalPath = req.files?.coverImage[0]?.path;

        coverImage = await uploadFileOnCloudinary(coverImageLocalPath);

        if (!coverImage) {
            notes = "User registered successfully, but could not upload cover image due to internal error";
        }


    }

    const avatar = await uploadFileOnCloudinary(avatarLocalPath);

    if (!avatar) {
        throw new Apierror(400, "Avatar file is required");
    }

    const user = await User.create({
        username,
        fullName,
        password,
        email,
        avatar: avatar.url,
        coverImage: coverImage?.url || "",
        avatarPublicId:avatar.public_id,
        coverImagePublicId:coverImage?.public_id ||""
    })
    const responseUser = user.toObject();
    delete responseUser.password;
    delete responseUser.refreshToken;

    res.status(201).json(new Apiresponse(responseUser, 201, notes || "User created successfully"));

})


const loginUser = asyncHandler(async (req, res) => {

    const { username, email, password } = req.body;

    if (!username && !email) {
        throw new Apierror(400, "username or email is required");
    }
    if (!password) {
        throw new Apierror(400, "password is required")
    }

    const user = await User.findOne({
        $or: [{ username }, { email }]
    }).select("+password")

    if (!user) {
        throw new Apierror(404, "User does not exist")
    }

    const isCorrectPassword = await user.IsValidPassword(password)

    if (!isCorrectPassword) {
        throw new Apierror(400, "Invalid credentials")
    }

    const { refreshToken, accessToken } = await generateTokens(user)


    const options = {
        httpOnly: true,
        secure: true
    }

    return res.status(200)
        .cookie("accessToken", accessToken, options)
        .cookie("refreshToken", refreshToken, options)
        .json(
            new Apiresponse({
                refreshToken: refreshToken,
                accessToken: accessToken
            }
                , 200,
                "Logged in successfully")
        )

})

const LogoutUser = asyncHandler(async (req, res) => {
    const userId = req.user._id

    const user = await User.findByIdAndUpdate(userId, {
        $unset: { refreshToken: 1 }
    })

    const options = {
        httpOnly: true,
        secure: true
    }
    res.clearCookie("accessToken", options)
        .clearCookie("refreshToken", options)
        .status(200)
        .json(new Apiresponse(200, "Logged out successfully"))

})

const generateNewTokens = asyncHandler(async (req, res) => {

    const refreshTokenOld = req.cookies?.refreshToken || req.body?.refreshToken;

    if (!refreshTokenOld) {
        throw new Apierror(400, "Unauthorized request");
    }
    try {

        const decoded = jwt.verify(refreshTokenOld, process.env.REFRESH_TOKEN_SECRET);

        console.log(decoded)


        const user = await User.findById(decoded._id).select("+refreshToken");

        if (user.refreshToken !== refreshTokenOld) {
            throw new Apierror(400, "Invalid or expired refresh token")
        }

        const { refreshToken, accessToken } = await generateTokens(user);

        const options = {
            httpOnly: true,
            secure: true
        }

        return res
            .status(200)
            .cookie("accessToken", accessToken, options)
            .cookie("refreshToken", refreshToken, options)
            .json(
                new Apiresponse(200, { accessToken, refreshToken }, "Access token refreshed successfully")
            );
    } catch (error) {
        throw new Apierror(400, error?.message)
    }



})

const ChangePassword = asyncHandler(async (req, res) => {

    const userId = req.user._id

    const { OldPassword, NewPassword } = req.body;

    if (!OldPassword || !NewPassword) {
        throw new Apierror(400, "Old password and new password are required");
    }

    if (OldPassword == NewPassword) {
        throw new Apierror(400, "Old password and new password cannot be same");
    }

    const user = await User.findById(userId).select("+password");

    const isCorrectPassword = await user.IsValidPassword(OldPassword);
    if (!isCorrectPassword) {
        throw new Apierror(400, "Invalid password");
    }

    user.password = NewPassword;

    await user.save();

    res.status(200).json(
        new Apiresponse({}, 200, "Password changed successfully")
    )

})

const changeAvatar = asyncHandler(async (req, res) => {

    const avatarLocalPath = req.file?.path;

    const userId = req.user._id

    if (!avatarLocalPath) {
        throw new Apierror(400, "Avatar image is required");
    }

    const avatar = await uploadFileOnCloudinary(avatarLocalPath);

    if (!avatar) {
        throw new Apierror(500, "Sorry could not change avatar image,try again");
    }

    const user = await User.findByIdAndUpdate(userId, {
        avatar: avatar.url,
        avatarPublicId:avatar.public_id
    },
        {
            returnDocument: 'before'
        });
    const response=await DeleteFileOnCloudinary(user.avatarPublicId);

    return res.status(200).json(
        new Apiresponse(user, 200, "Avatar updated successfully")
    );
})

const UpdateCoverImage = asyncHandler(async (req, res) => {

    const userId = req.user._id;

    const coverImageLocalPath = req.file?.path;

    if (!coverImageLocalPath) {
        throw new Apierror(400, "Cover Image is required");
    }

    const coverImage = await uploadFileOnCloudinary(coverImageLocalPath);

    if (!coverImage) {
        throw new Apierror(500, "Sorry could not update cover image,try again");
    }

    const publicId=await User.findById(userId).select("coverImagePublicId");

    if(publicId){
        await DeleteFileOnCloudinary(publicId);
    }

    const user = await User.findByIdAndUpdate(userId, {
        coverImage: coverImage.url,
        coverImagePublicId:coverImage.public_id

    },
        {
            returnDocument: 'after'
        });

    return res.status(200).json(
        new Apiresponse(user, 200, "cover image updated successfully")
    );
});

const getChannelDetails = asyncHandler(async (req, res) => {
    const { username } = req.params;

    if (!username) {
        throw new Apierror(400, "username name is required")
    }

    const channel = await User.aggregate([
        {
            $match: {
                username: username?.toLowerCase()
            }
        },
        {
            $lookup: {
                from: "subscriptions",
                localField: "_id",
                foreignField: "channel",
                as: "subscribers"

            }
        },
        {
            $lookup: {
                from: "subscriptions",
                localField: "_id",
                foreignField: "subscriber",
                as: "subscribedTo"
            }
        },
        {
            $addFields: {
                SubscriberCount: {
                    $size: "$subscribers"
                },
                SubscribedToCount: {
                    $size: "$subscribedTo"
                },
                IsSubscribed: {
                    $cond: {
                        if: { $in: [new mongoose.Types.ObjectId(req.user?._id), "$subscribers.subscriber"] },
                        then: true,
                        else: false
                    }
                }
            }
        },
        {
            $project: {
                username: 1,
                fullName: 1,
                email: 1,
                avatar: 1,
                coverImage: 1,
                SubscriberCount: 1,
                SubscribedToCount: 1,
                IsSubscribed: 1,
                subscribedTo: 1
            }
        }
    ]);
    console.log(channel);
    if (!channel) {
        throw new Apierror(400, "Channel not found...");
    }

    return res.status(200).json(channel[0], 200, "Channel fetched successfully...")
})


const getUserWatchHistory = asyncHandler(async (req, res) => {

    const user = await User.aggregate([
        {
            $match: {
                _id: new mongoose.Types.ObjectId(req.user?._id)
            }
        },
        {
            $lookup:{
                from:"videos",
                localField:"watchHistory",
                foreignField:"_id",
                as:"WatchHistory",
                pipeline:[{
                    $lookup:{
                        from:"users",
                        localField:"owner",
                        foreignField:"_id",
                        as:"owner",
                        pipeline:[
                        {
                            $project:{
                            "username":1,
                            "avatar":1,
                            "fullName":1
                        }
                }
                        ]

                    }
                },
              
                {
                    $addFields:{
                        owner:{
                            $first:"$owner"
                        }
                    }
                }
            ]
            }
        },
        {
            $addFields:{
                WatchHistory:"$WatchHistory"
            }
        },{
            $project:{
                "WatchHistory":1
            }
        }
    
    ]);

    console.log(user);

    res.status(200)
    .json(new Apiresponse(user,200,"Watch history fetched sucessfully.."))
})


const getUserLikedVideo=asyncHandler( async(req,res)=>{
    const LikedVideos=await Like.aggregate([
        {
            $match:{
                User:new mongoose.Types.ObjectId(req.user._id)
            }
        },
        {
            $lookup:{
                from:"videos",
                localField:"Video",
                foreignField:"_id",
                as:"Videos",

                pipeline:[
                    {
                        $lookup:{
                            from:"users",
                            localField:"owner",
                            foreignField:"_id",
                            as:"owners",
                            pipeline:[{
                                $project:{
                                    username:1,
                                    fullName:1,
                                    avatar:1
                                }
                            }]
                        }
                    },
                    {
                        $addFields:{
                            owner:"$owners"
                        }
                    }
                ]
            }   
        },
        {
            $project:{
                Videos:1
            }
        }
    ]);

    if(LikedVideos.length==0){
        return res.status(200).json(new Apiresponse({},200,"User haven't liked any video"))
    }

    return res.status(200).json(new Apiresponse(LikedVideos,200,"Liked Videos fethced successfully"));
})

export { registerUser, loginUser, LogoutUser, generateNewTokens, ChangePassword, changeAvatar, UpdateCoverImage, getChannelDetails,getUserWatchHistory,getUserLikedVideo }