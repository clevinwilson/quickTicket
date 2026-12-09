
import { ApiResponse } from "../utils/api-response.ts";
import { asyncHandler } from "../utils/async-handler.ts"

const CreateNewTicket =  asyncHandler((req, res)=>{
     return res.status(200).json(new ApiResponse(200, "yess", "new ticket api "));
});


export { CreateNewTicket };