import { Video } from "../models/video.model.js";
import { User } from "../models/user.model.js";
import { uploadFileOnCloudinary, DeleteFileOnCloudinary } from "../utils/cloudinary.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { Apierror } from "../utils/errorApi.js";
import { Apiresponse } from "../utils/resposeApi.js";
import mongoose from "mongoose"
import { Like } from "../models/like.model.js"
import { ReplyComment, Comment } from "../models/comment.model.js";

const VideoUpload = asyncHandler(async (req, res) => {
    const { title, description } = req.body;

    const thumbnailLocalPath = req.files?.thumbnail[0]?.path;

    const VideoLocalPath = req.files?.video[0]?.path;

    if (!title || !description) {
        throw new Apierror(400, "Title and description are required")
    }

    if (!req.files || !Array.isArray(req.files.thumbnail) || !(req.files.thumbnail.length > 0)) {
        throw new Apierror(400, "Thumbnail is required")
    }


    if (!req.files || !Array.isArray(req.files.video) || !(req.files.video.length > 0)) {
        throw new Apierror(400, "Video is required")
    }

    const thumbnail = await uploadFileOnCloudinary(thumbnailLocalPath);

    const videoFile = await uploadFileOnCloudinary(VideoLocalPath);

    if (!videoFile || !thumbnail) {
        throw new Apierror(500, "Sorry could not upload video at the moment, try again");
    }

    const video = await Video.create({
        videoFile: videoFile.url,
        thumbnail: thumbnail.url,
        videoFilePublicId: videoFile.public_id,
        thumbnailPublicId: thumbnail.public_id,
        title,
        description,
        owner: req.user._id,
        duration: videoFile.duration
    })

    if (!video) {
        throw new Apierror(500, "Sorry could not upload video at the moment, try again");
    }

    res.status(200).json(
        new Apiresponse(video, 200, "Video uploaded")
    );

});

const GetVideo = asyncHandler(async (req, res) => {
    /* 
        -Match video
        -send video with channel subscribers,views and video details
        -increase video views
        -add video to req user's watch history
    */
    const { vid_id } = req.params;


    if (!vid_id) {
        throw new Apierror(400, "Video Id is required");
    }



    const video = await Video.aggregate([
        {
            $match: {
                _id: new mongoose.Types.ObjectId(vid_id),
                isPublished: true
            }
        },
        {
            $lookup: {
                from: "users",
                localField: "owner",
                foreignField: "_id",
                as: "Channel",
                pipeline: [
                    // 1. Look up subscriptions inside the user pipeline
                    {
                        $lookup: {
                            from: "subscriptions",
                            let: { userId: "$_id" },
                            pipeline: [
                                {
                                    $match: {
                                        $expr: {
                                            $eq: ["$channel", "$$userId"]
                                        }
                                    }
                                },
                                {
                                    $count: "count"
                                }
                            ],
                            as: "subscribers"
                        }
                    },
                    // 2. Extract the count value from the array (default to 0 if no subscribers)
                    {
                        $addFields: {
                            subscribersCount: {
                                $ifNull: [
                                    { $arrayElemAt: ["$subscribers.count", 0] },
                                    0
                                ]
                            }
                        }
                    },
                    // 3. Project only the necessary channel fields
                    {
                        $project: {
                            _id: 1,
                            username: 1,
                            fullName: 1,
                            avatar: 1,
                            subscribersCount: 1
                        }
                    }
                ]
            }
        },
        // 4. Flatten Channel from an array [ {} ] to a single object {}
        {
            $addFields: {
                Channel: { $arrayElemAt: ["$Channel", 0] }
            }
        },
        {
            $lookup: {
                from: "likes",
                localField: "_id",
                foreignField: "Video",
                as: "likes",

                pipeline: [{
                    $lookup: {
                        from: "users",
                        localField: "User",
                        foreignField: "_id",
                        as: "user",
                        pipeline: [{
                            $project: {
                                username: 1,
                                fullName: 1,
                                avatar: 1
                            }
                        }]

                    }
                }, {
                    $addFields: {
                        user: { $first: "$user" }
                    }
                },
                {
                    $project: {
                        user: 1,
                        _id: 0
                    }
                }, {
                    $facet: {
                        documents: [{ $limit: 100 }],
                        totalCount: [{ $count: "count" }]
                    }
                },
                ]
            }
        }, {
            $addFields: {
                totaLikes: { $first: ["$likes.totalCount"] },
                LikedBy: { $first: ["$likes.documents"] }
            }
        },
        {
            $unwind: "$totaLikes"

        },
        {
            $lookup: {
                from: "comments",
                localField: "_id",
                foreignField: "Video",
                as: "comments",
                pipeline: [{
                    $lookup: {
                        from: "users",
                        localField: "User",
                        foreignField: "_id",
                        as: "by",
                        pipeline: [{
                            $project: {
                                username: 1,
                                fullName: 1,
                                avatar: 1,
                            }
                        }]
                    }
                },
                {
                    $addFields: {
                        by: { $first: "$by" }
                    }
                },
                {
                    $project: {
                        updatedAt: 0,
                        __v: 0
                    }
                }, {
                    $lookup: {
                        from: "replycomments",
                        localField: "_id",
                        foreignField: "CommentRepliedTo",
                        as: "replies",

                        pipeline: [{
                            $lookup: {
                                from: "users",
                                localField: "User",
                                foreignField: "_id",
                                as: "repliedby",
                                pipeline: [{
                                    $project: {
                                        username: 1,
                                        fullName: 1,
                                        avatar: 1,
                                    }
                                }]
                            }
                        },
                        {
                            $addFields: {
                                repliedby: { $first: "$repliedby" }
                            }
                        },
                        {
                            $project: {
                                repliedby: 1,
                                replycomment: 1,
                            }
                        }]
                    }

                }]

            }
        },
        // 5. Final Video document projection
        {
            $project: {
                videoFile: 1,
                thumbnail: 1,
                title: 1,
                description: 1,
                duration: 1,
                views: 1,
                Channel: 1,
                totaLikes: 1,
                LikedBy: 1,
                comments: 1
            }
        }
    ]);
    if (video.length == 0) {
        throw new Apierror(400, "Video not found")
    }

    const user = await User.findByIdAndUpdate(req.user._id,
        {
            $push: { watchHistory: vid_id }
        }
    );
    await Video.findByIdAndUpdate(vid_id, {
        $inc: { views: 1 }
    });

    console.log(video);

    res.status(200).json(new Apiresponse(video[0], 200, "Video fetched successfully"));
});

const DeleteVideo = asyncHandler(async (req, res) => {

    const { VidId } = req.params;

    if (!VidId) {
        throw new Apierror(400, "Video is required")
    }

    const DeletedVideo = await Video.findOneAndDelete({
        _id: VidId,
        owner: req.user._id
    });
    if (!DeletedVideo) {
        throw new Apierror(400, "Video not found")
    }
    await DeleteFileOnCloudinary(DeletedVideo.videoFilePublicId);
    await DeleteFileOnCloudinary(DeletedVideo.thumbnailPublicId);

    res.status(203).json(new Apiresponse({}, 202, "Video deleted successfully"));

});

const MakeVideoPrivate = asyncHandler(async (req, res) => {
    const { VidId } = req.params;
    if (!VidId) {
        throw new Apierror(400, "Video is required");
    }

    const video = await Video.findOneAndUpdate(
        {
            _id: VidId,
            owner: req.user._id
        },
        {
            isPublished: false
        },
        {
            returnDocument: "after"
        });
    console.log(video);
    if (!video) {
        throw new Apierror(400, "Could not make the video private,try again");
    }

    return res.status(209).json(new Apiresponse({}, 209, "Video is private now"))
});


const MakeVideoPublic = asyncHandler(async (req, res) => {
    const { VidId } = req.params;
    console.log(req.user._id)

    if (!VidId) {
        throw new Apierror(400, "Video is required");
    }

    const video = await Video.findOneAndUpdate(
        {
            _id: VidId,
            owner: req.user._id
        },
        {
            isPublished: true
        },
        {
            returnDocument: "after"
        });
    console.log(video);

    if (!video) {
        throw new Apierror(400, "Could not make the video private,try again");
    }

    return res.status(209).json(new Apiresponse({}, 209, "Video is public now"))
});

const LikeVideo = asyncHandler(async (req, res) => {
    const { VidId } = req.params;

    if (!VidId) {
        throw new Apierror(400, "Video is required");
    }

    const IsLiked = await Like.findOne({
        User: req.user._id,
        Video: VidId
    })

    if (IsLiked) {
        throw new Apierror(400, "User already liked the video")
    }

    const like = await Like.create({
        User: req.user._id,
        Video: VidId
    });

    return res.status(200).json(new Apiresponse({}, 200, "Liked video successfully"))
});

const CommentOnVideo = asyncHandler(async (req, res) => {
    const { VidId } = req.params;

    const { comment } = req.body;

    if (!VidId || !comment) {
        throw new Apierror(400, "Comment and video id are required")
    }

    const NewComment = await Comment.create({
        Video: VidId,
        comment,
        User: req.user._id
    });

    if (!NewComment) {
        throw new Apierror(500, "Could not comment due to internal error")
    }

    return res.status(200).json(NewComment, 200, "Commented sucessfully");
})

const ReplyOnComment = asyncHandler(async (req, res) => {

    const { comment } = req.params;
    const { reply } = req.body;

    if (!reply || !comment) {
        throw new Apierror(400, "Comment is required yo")
    }

    const NewComment = await ReplyComment.create({
        replycomment: reply,
        CommentRepliedTo: comment,
        User: req.user._id
    });

    if (!NewComment) {
        throw new Apierror(500, "Could not comment due to internal error")
    }

    return res.status(200).json(NewComment, 200, "Commented sucessfully");
})

const HomePage = asyncHandler(async (req, res) => {
    const lastId = req.params?.lastId;

    const pipeline = [];

    if (lastId) {
        pipeline.push({
            $match: {
                _id: {
                    $lt: new mongoose.Types.ObjectId(lastId)
                }
            }
        })
    }

    pipeline.push({
        $sort: {
            _id: -1
        }
    }, {
        $limit: 20
    },
    {
        $lookup: {
            from: "users",
            let: {
                ownerId: "$owner"
            },
            pipeline: [{
                $match: {
                    $expr: {
                        $eq: ["$_id", "$$ownerId"]
                    }
                }
            },
            {
                $project: {
                    username: 1,
                    avatar: 1,
                    fullName: 1
                }
            }],
            as: "owners",      
            }
        },{
            $addFields: {
                owners: { $first: "$owners" }
            }
        } ,
        {
            $project:{
                videoFile:1,
                thumbnail:1,
                title:1,
                duration:1,
                views:1,
                owners:1
            }
        
        });

        const videos=await Video.aggregate(pipeline);

        return res.status(200).json({
        data:new Apiresponse(videos,200,"Videos fetched successfully"),
        nextCursor:videos.length>0?videos[videos.length-1]._id:null,
        hasmore:videos.lenth==20
    });
})







export { VideoUpload, GetVideo, DeleteVideo, MakeVideoPrivate, MakeVideoPublic, LikeVideo, CommentOnVideo, ReplyOnComment,HomePage }