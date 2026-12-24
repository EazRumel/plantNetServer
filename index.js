require("dotenv").config();

const express = require("express");
const jwt = require("jsonwebtoken")
const cors = require("cors");

const cookieParser = require("cookie-parser");
const morgan = require('morgan')

const app = express()
const stripe = require('stripe')(process.env.Payment_Secret_Key);
const port = process.env.PORT || 3000; 




//middlewares 
app.use(cors({
  origin: [
    "http://localhost:5173",
    "https://tree-planet-d253c.web.app"
  ],
  credentials: true
}));
app.use(express.json());
app.use(cookieParser());
app.use(morgan("dev"));








// const { MongoClient, ServerApiVersion } = require('mongodb');


// Create a MongoClient with a MongoClientOptions object to set the Stable API version



const { MongoClient, ServerApiVersion, ObjectId, CommandSucceededEvent } = require('mongodb');
const { pipeline } = require("node:stream");
const uri = `mongodb+srv://${process.env.DB_USER}:${process.env.DB_PASS}@cluster0.t89ec.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0`;

// Create a MongoClient with a MongoClientOptions object to set the Stable API version
const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  }
});

async function run() {


  //try with the tasks in backend
  try {
    // Connect the client to the server	(optional starting in v4.7)

    //  await client.connect();
    // Send a ping to confirm a successful connection
    

    const reviewCollection = client.db("treePlanet").collection("reviews");

    const orderCollection = client.db("treePlanet").collection("orders");
   
  const userCollection = client.db("treePlanet").collection("users");

   const plantsCollection = client.db("treePlanet").collection("plants");

   const cartCollection = client.db("treePlanet").collection("carts");

   const paymentCollection = client.db("treePlanet").collection("payments");

 





   //jwt related api


// app.post("/jwt",(req,res)=>{
//      const user = req.body;
//      const token = jwt.sign(user,process.env.JWT_TOKEN,{expiresIn:"1h"})
//      res.cookie("token",token,{
//       httpOnly:true,
//       secure:true,
//       sameSite:"none"
//      })
//      .send({success:true});
//    })

    

  //  const verifyToken =(req,res,next)=>{

  //      const token = req?.cookies?.token;
  //      console.log("to check the cookies if it exists or not",req.cookies)
  //     if(!token){
  //       res.status(401).send({message:"Unauthorized Access"})
  //     }
  //     jwt.verify(token,process.env.JWT_TOKEN,(error,decoded)=>

  //     {
  //        if(error){
  //         return res.status(401).send({message:"Unauthorized Access"})
  //        }
  //         req.user = decoded;
  //         next();
  //     }
  //   )}
   

app.post("/jwt", (req, res) => {
  const email = req.body?.email;
  if (!email) return res.status(400).send({ message: "email required" });
  const token = jwt.sign({ email }, process.env.JWT_TOKEN, { expiresIn: "1h" });
  res.send({ token });
});

app.post("/logOutJwt",async(req,res)=>{
      res.clearCookie("token",{
        httpOnly:true,
        secure:false,
        sameSite:"lax"
      })
      .send({success:true})
   }) 

// const verifyToken = (req, res, next) => {
//   const authHeader = req.headers.authorization;
//   if (!authHeader?.startsWith("Bearer ")) {
//     return res.status(401).send({ message: "Unauthorized Access" });
//   }
//   const token = authHeader.split(" ")[1];
//   jwt.verify(token, process.env.JWT_TOKEN, (error, decoded) => {
//     if (error) {
//       console.log("JWT error:", error.message);
//       return res.status(401).send({ message: "Unauthorized Access" });
//     }
//     req.user = decoded;
//     next();
//   });
// };

const verifyToken = (req, res, next) => {
  const authHeader = req.headers.authorization;
  console.log("AUTH HEADER:", authHeader ? authHeader.slice(0, 20) + "..." : "MISSING");
  if (!authHeader?.startsWith("Bearer ")) {
    return res.status(401).send({ message: "Unauthorized Access" });
  }
  const token = authHeader.split(" ")[1];
  jwt.verify(token, process.env.JWT_TOKEN, (error, decoded) => {
    if (error) {
      console.log("JWT error:", error.message);
      return res.status(401).send({ message: "Unauthorized Access" });
    }
    req.user = decoded;
    next();
  });
}; 






    //verify admin middleware

    const verifyAdmin =async(req,res,next)=>{
      //console.log("verify from verify token",req.user.email);
      const email = req?.user?.email;
      const query = {email:email};
      const data = await userCollection.findOne(query);
      if(!data || data?.role !=="admin"){
        return res.status(403).send({message:"Forbidden Access"})
      }
      next();
    }

    const verifySeller = async(req,res,next)=>{
     const email = req?.user?.email;
     const query = {email:email};
     const result = await userCollection.findOne(query);
     if(!result || result.role !== "seller"){
      return res.status(403).send({message:"Forbidden Access"})
     }
     next();
    }



   //get plants


  app.post("/plants",async(req,res)=>{
    const plant = req.body;
    const result = await plantsCollection.insertOne(plant);
    res.send(result); 
  })

  app.get("/plants/seller",verifyToken,verifySeller,async(req,res)=>{
      const email = req.user.email;
      //console.log("EmAIL: ",email)
      const query = {"seller.email":email}
      //console.log("From Seller",query);
      const result = await plantsCollection.find(query).toArray();
      res.send(result);
   })

   app.get("/plants",async(req,res)=>{

    const result = await plantsCollection.find().toArray();
    res.send(result);
   })


   app.patch("/plants/:id",async(req,res)=>{
    const plant = req.body;
    const id = req.params.id;
    const filter = {_id:new ObjectId(id)};
    

    const updatedDoc = {$set:{
          name:plant.name,
          category:plant.category,
          difficulty:plant.difficulty,
          light:plant.light,
          watering:plant.watering,
          price:plant.price,
          currency:plant.currency,
          quantity:plant.quantity,
          isFeatured:plant.isFeatured,
          description:plant.description,
          image:plant.image,
    }
  }
    const result = await plantsCollection.updateOne(filter,updatedDoc);
    res.send(result);
   })

   

   app.delete("/plants/:id",verifyToken,verifySeller,async(req,res)=>{
    const id = req.params.id;
    const query = {_id:new ObjectId(id)}
    const result = await plantsCollection.deleteOne(query);
    res.send(result);
   })



    app.get("/plants/:id",async(req,res)=>{
     
    const id = req.params.id;
    const query = {_id : new ObjectId (id)}
    result = await plantsCollection.findOne(query);
    res.send(result);
  })

    //patch the increment decrement of quantity

  app.patch("/plants/quantity/:id",verifyToken,async(req,res)=>{
    const { updateQuantity,status } = req.body;
    const quantity = Number(updateQuantity)
    const id = req.params.id;
    const filter = {_id: new ObjectId(id)}
    let updatedDoc
    if (status === "decrease"){
      updatedDoc = {
        $inc: {
          quantity:-quantity
        }
    }
    }

    if(status === "increase"){
         updatedDoc = {
        $inc: {
          quantity:quantity
        }
    }
    }
    const result = await plantsCollection.updateOne(filter,updatedDoc)
    res.send(result)
     //console.log("Id is: ",id)
  })


  //orders api

  app.post("/order",verifyToken,async(req,res)=>{
    const orderInfo = req.body;
    const result = await orderCollection.insertOne(orderInfo);
    res.send(result);
  })

  app.delete("/order/:id",async(req,res)=>{
    const id = req.params.id;
    const query = {_id : new ObjectId(id)}
    const order = await orderCollection.findOne(query);
    if(order.status === "Delivered"){
      return res.status(409).send("Cannot be deleted once delivered");
    }
    const result = await orderCollection.deleteOne(query);

    res.send(result);
  })


  app.get("/customer/order/:email",async(req,res)=>{
    const email = req.params.email;
    const query = {"customer.email":email}
    // const result = await orderCollection.find(query).toArray();

    const result = await orderCollection.aggregate([
      {
        $match:query
      },
      {
         $addFields: {
         plantId:{$toObjectId:"$plantId"}
       }
      },
      {
        $lookup:{
          from:"plants",
          localField:"plantId",
          foreignField:"_id",
          as:"plants"
        },  
      }
      ,
      {
        $unwind:"$plants"
      }, 
      {
        $addFields:{
          name:"$plants.name",
          category:"$plants.category",
          image:"$plants.image"
        },
      },
      {
        $project:{
          plants:0
        }
      }
    ]).toArray();

  
    res.send(result);
  })


  //admin statistics api

 app.get("/order-stats", async (req, res) => {
  const categoryStats = await orderCollection.aggregate([
   {
  $lookup: {
    from: "plants",
    let: {
      plantId: { $toObjectId: "$plantId" }
    },
    pipeline: [
      {
        $match: {
          $expr: {
            $eq: ["$_id", "$$plantId"]
          }
        }
      }
    ],
    as: "plants"
  }
},
    {
      $unwind: "$plants"
    },
    {
      $group: {
        _id: "$plants.category",
        count: { $sum: 1 }
      }
    },
    {
      $project: {
        _id: 0,
        name: "$_id",
        value: "$count"
      }
    }
]).toArray();

  res.send(categoryStats);
});

  app.get("/admin-stats",async(req,res)=>{
    const totalUser = await userCollection.estimatedDocumentCount();
    const totalPlants = await plantsCollection.estimatedDocumentCount();

  //  const allOrder = await orderCollection.find().toArray();

  const orderDetails = await orderCollection.aggregate([
    {
      $group:{
        _id:null,
        totalRevenue:{$sum:"$price"},
        totalOrder:{$sum:1}
      }
    },{
      $project:{
        _id:0
      }
    }
  ]).toArray();

    res.send({totalUser,totalPlants,...orderDetails[0]});
  })
  
  //create payment intent (for a single item)

  app.post("/create-payment-intent",async(req,res)=>{
    const {plantId,quantity} = req.body;
    const plant = await plantsCollection.findOne({_id:new ObjectId(plantId)})
    const totalPrice = plant.price * quantity * 100;
    if(!plant){
      res.status(401).send({message:"Unauthorized"});
    }

    const 
{client_secret}
 = await stripe.paymentIntents.create({
  amount: totalPrice,
  currency: 'usd',
  automatic_payment_methods: {
    enabled: true,
  },
});
    res.send({clientSecret:client_secret});
})


// cart payment for multiple item

app.post("/create-cart-payment-intent", verifyToken, async (req, res) => {
  try {
    const email = req.user.email;

    // Get all cart items of the logged-in user
    const cartItems = await cartCollection.find({ email }).toArray();

    if (cartItems.length === 0) {
      return res.status(400).send({
        message: "Your cart is empty",
      });
    }

    let totalPrice = 0;

    // Calculate the total price of all cart items
    for (const item of cartItems) {
      const plant = await plantsCollection.findOne({
        _id: new ObjectId(item.cartId),
      });

      if (!plant) {
        return res.status(404).send({
          message: `${item.name} is no longer available`,
        });
      }

      // Check available stock
      if (item.quantity > plant.quantity) {
        return res.status(400).send({
          message: `Insufficient stock for ${plant.name}`,
        });
      }

      totalPrice += plant.price * item.quantity;
    }

    // Convert dollars into cents
    const amount = Math.round(totalPrice * 100);

    // Create Stripe PaymentIntent
    const paymentIntent = await stripe.paymentIntents.create({
      amount,
      currency: "usd",
      automatic_payment_methods: {
        enabled: true,
      },
    });

    res.send({
      clientSecret: paymentIntent.client_secret,
    });

  } catch (error) {
    console.error(error);

    res.status(500).send({
      message: "Failed to create payment intent",
    });
  }
});

  // app.get("/seller-order/:email",async(req,res)=>{

  //     const email = req.params.email;
  //     const query = {seller:email};
  //     //console.log(query)
  //     const result = await orderCollection.aggregate([
  //       {
  //         $match:query
  //       },
  //       {
  //         $addFields:{
  //           plantId:{$toObjectId:"$plantId"}
  //         }
  //       },
  //       {
  //         $lookup:{
  //           from:"plants",
  //           localField:"plantId",
  //           foreignField:"_id",
  //           as:"plants"
  //         }
  //       },
  //       {
  //            $unwind:"$plants"
  //       },
  //       {
  //         $addFields:{
  //           name:"$plants.name"
  //         }
  //       },
  //       {
  //         $project:{
  //           plants:0
  //         }
  //       }
  //     ]).toArray();
  //     res.send(result)
  //     //console.log("Result is: ",result)
  // })

  

   

  //get reviews
 

  app.patch("/manageOrders/:id",async(req,res)=>{
    const id = req.params.id;
    const {status} = req.body;
    const filter = {_id: new ObjectId(id)}
    const updatedDoc = {
      $set:{status}
    }
    const result = await orderCollection.updateOne(filter,updatedDoc)
    res.send(result)
  })
 
  app.get("/seller-order/:email",verifyToken,verifySeller,async(req,res)=>{
    const email = req.params.email;
    const query = {seller:email}
    const result = await orderCollection.aggregate([
      {
        $match:query
      },
      {
        $addFields:{
          plantId:{
            $toObjectId:"$plantId"
          }
        }
      },
      {
       $lookup:{
        from:"plants",
        localField:"plantId",
        foreignField:"_id",
        as:"plants"
       }
      },
      {
        $unwind:"$plants"
      },
      {
        $addFields:{
          name:"$plants.name"
        }
      },
      {
        $project:{
          plants:0
        }
      }
    ]).toArray();
    res.send(result)
    //console.log("From server side: ",result)
  })
  
  app.get("/reviews",async(req,res)=>{
    const result = await reviewCollection.find().toArray();
    res.send(result);
  })

  //post reviews
  app.post("/review",async(req,res)=>{
    const user = req.body;
    const result = await reviewCollection.insertOne(user);
  })



 

  app.post("/users", async(req,res)=>{
  const user = req.body;

  const query = { email: user.email };

  const existingUser = await userCollection.findOne(query);

  if(existingUser){
    return res.send({
      message:"User already exists",
      insertedId:null
    });
  }

  const result = await userCollection.insertOne({
    ...user,
    role:"customer",
    // status:"customer"
  });

  res.send(result);
});

app.get("/all-users/:email",verifyToken,verifyAdmin,async(req,res)=>{
  const email = req.params.email
  const query = {email : {$ne:email}} //$ne = not equal to
 const result = await userCollection.find(query).toArray();
 res.send(result);
 //console.log(result)
})


app.patch("/users/role/:email",verifyToken,verifyAdmin,async(req,res)=>{
  const email = req.params.email;
  const {role} = req.body;
  const query = {email:email};
  const updateDoc = {
    $set:{
      role,
      status:"Verified"
    }
  }
  const result = await userCollection.updateOne(query,updateDoc);
  res.send(result);
})




  app.patch("/users/:email",async(req,res)=>{
    const email = req.params.email;
    const query = {email}
    const user = await userCollection.findOne(query);

    if(!user){
      res.status(404).send("User not found")
    }
    if( user.status === "Requested"){
      res.status(400).send("You have already requested,please wait")
    }


    const updateDoc = {
      $set:{
        status:"Requested",
      },
    }
    const result = await userCollection.updateOne(query,updateDoc)
    //console.log(result);
    res.send(result);
  })


  //get users api
  app.get("/users",async(req,res)=>{
    const result = await userCollection.find().toArray();
    res.send(result);
  })


  //user role related api

  app.get("/users/role/:email",async(req,res)=>{
    const email = req.params.email;
    const query = {email}
    const result = await userCollection.findOne(query)
    res.send({role:result?.role})
  })

  app.delete("/users/:id",async(req,res)=>{
    const id = req.params.id;
    const query = {_id:new ObjectId(id)};
    const result = await userCollection.deleteOne(query);

    res.send(result);
  })

  //cart related apis

  // app.post("/carts",verifyToken,async(req,res)=>{
  //   const cartItem = req.body;
  //   const result = await cartCollection.insertOne(cartItem);
  //   res.send(result);
  // })


  app.post("/carts", verifyToken, async (req, res) => {
  try {
    const cartItem = req.body;

    //console.log("Cart item:", cartItem);
   //console.log("Decoded token:", req.decoded);

    const email = req.user.email;

    if (!email) {
      return res.status(401).send({
        message: "User email not found in token",
      });
    }

    if (!cartItem.cartId || !Number.isInteger(Number(cartItem.quantity)) || Number(cartItem.quantity) < 1) {
      return res.status(400).send({
        message: "Invalid cart item or quantity",
      });
    }

    const query = {
      email,
      cartId: cartItem.cartId,
    };

    const existingItem = await cartCollection.findOne(query);

    if (existingItem) {
      const result = await cartCollection.updateOne(query, {
        $inc: {
          quantity: Number(cartItem.quantity),
        },
      });

      return res.send(result);
    }

    const newItem = {
      ...cartItem,
      email,
      quantity: Number(cartItem.quantity),
    };

    const result = await cartCollection.insertOne(newItem);

    res.send(result);
  } catch (error) {
    //console.error("POST /carts ERROR:", error);

    res.status(500).send({
      message: "Failed to add item to cart",
      error: error.message,
    });
  }
});

 
  app.get("/carts",verifyToken,async(req,res)=>{
    const email = req.query.email;

    const query = {email:email};

    const result = await cartCollection.find(query).toArray();
    res.send(result);
  })


  app.patch("/carts/:id",async(req,res)=>{
    const cartId = req.params.id;
    const {quantity} = req.body;
    const query = {_id:new ObjectId(cartId)}
    const updateDoc = {
      $set:
      {quantity}
    }
    const result = await cartCollection.updateOne(query,updateDoc);
    res.send(result);
    })


  app.delete("/carts/:id",async(req,res)=>{
    const id = req.params.id;
    const query = {_id: new ObjectId(id)};
    const result = await cartCollection.deleteOne(query);
    res.send(result);
  })

  app.delete("/carts", verifyToken, async (req, res) => {
  try {
    const result = await cartCollection.deleteMany({
      email: req.user.email,
    });

    res.send(result);
  } catch (error) {
    //console.error("Failed to clear cart:", error);
    res.status(500).send({ message: "Failed to clear cart" });
}
});

  //payment intent api


    app.post("/payments", async (req, res) => {
      const paymentData = req.body;
      const paymentResult = await paymentCollection.insertOne(paymentData)
      console.log(paymentData)

      // const query = {
      //   _id: {
      //     $in: payment.cartId.map(id => new ObjectId(id))
      //   }
      // }
      // console.log("Payments",paymentResult)
      // const deleteResult = await cartCollection.deleteMany(query)
      res.send({ paymentResult })
    })


  app.get("/payments/:email",verifyToken,async(req,res)=>{
    const query = {email:req.params.email};
    console.log("Query is: ",query)
    // console.log("Decoder: ",req.decoded.email)
    // if(req.params.email!==req.decoded.email){
    //   return res.status(403).send({message:"Forbidden Access"});
    // }
    const result = await paymentCollection.find(query).toArray();
    res.send(result);
  });

  app.get("/payments",async(req,res)=>{
    const result = await paymentCollection.find().toArray()
    res.send(result)
  })

  


// await client.db("admin").command({ ping: 1 });
    //console.log("Pinged your deployment. You successfully connected to MongoDB!");



   
  }

  //catch if any error occurs
  // catch{

  // }
   finally {
    // Ensures that the client will close when you finish/error
    // await client.close();
  }
}
run().catch(console.dir);


app.get("/",(req,res)=>{
  res.send("Hello From Plant Net");
})

app.listen(port,()=>{
  //console.log(`Plant Net is running on ${port}`)
})
