import axios from 'axios';
import { API_BASE } from "../../config";

export const asyncgetusers=async()=>{
    try{
        const res=await axios.get(`${API_BASE}/api/auth/me`,{
            withCredentials:true
        });
        
        return res.data.user;
        
    }catch(err){
        console.log(err);
    }
}
export const asynclogout = async () => {
    try {
        const res = await axios.post(`${API_BASE}/api/auth/logout`, {}, {
            withCredentials: true
        });
        // console.log('Logout successful:', res.data.message);
        return res.data;
    } catch (err) {
        console.error('Logout error:', err);
        throw err;
    }
}