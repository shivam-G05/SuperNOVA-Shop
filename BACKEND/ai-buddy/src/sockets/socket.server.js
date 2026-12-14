const {Server}=require('socket.io');
const jwt=require('jsonwebtoken');
const cookie=require('cookie');
const agent=require('../agent/agent');

async function initSocketServer(httpServer){
    const io=new Server(httpServer,{
        cors: {
    origin:  "https://supernova-4suf.onrender.com",
    credentials: true
  }
        
    })


    io.use((socket, next) => {

        const cookies = socket.handshake.headers?.cookie;

        const { token } = cookies ? cookie.parse(cookies) : {};

        if (!token) {
            return next(new Error('Token not provided'));
        }

        try {
            const decoded = jwt.verify(token, process.env.JWT_SECRET);

            socket.user = decoded;
            socket.token = token;

            next()

        } catch (err) {
            next(new Error('Invalid token'));
        }

    })

    io.on('connection',(socket)=>{
        console.log('AI Buddy connected:', socket.user?.username);
        socket.on('message',async(data)=>{
            try {
                const agentResponse =await agent.invoke({
                messages:[
                    {
                        role:'user',
                        content:data
                    }
                ]
            },{
                metadata:{
                    token:socket.token
                }
            })

                const lastMessage = agentResponse.messages[ agentResponse.messages.length - 1 ]
                const c = lastMessage.content
                socket.emit('message', typeof c === 'string' ? c : (Array.isArray(c) ? c.map(p => p.text || '').join('') : String(c)))
            } catch (err) {
                // never let one failed LLM call crash the whole service
                console.error('AI Buddy error:', err.message)
                socket.emit('message', "Sorry, I hit a problem while thinking about that. Please try again in a moment.")
            }
        })


    })
}


module.exports={initSocketServer}