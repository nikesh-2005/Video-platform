const asyncHandler= (fn)=> async(req,res,next)=>{
    try{
        await fn(req,res,next);
    }catch(error){
        console.log('Error',error);
        
        res.status(500).json({
            "message":error.message
        })
    }
}

export {asyncHandler}

