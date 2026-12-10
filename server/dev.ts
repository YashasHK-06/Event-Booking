import "dotenv/config";
import {app} from "./app";
app.listen(Number(process.env.PORT||3001),()=>console.log("Eventora API ready"));
