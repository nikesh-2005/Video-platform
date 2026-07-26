class Apiresponse{
    constructor(data,statusCode,message,success=true){
        this.data=data;
        this.statusCode=statusCode;
        this.success=success;
        this.message=message;
    }
}

export {Apiresponse}