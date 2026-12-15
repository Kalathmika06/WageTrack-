const express=require('express'),path=require('path'),bcrypt=require('bcryptjs'),jwt=require('jsonwebtoken'),multer=require('multer'),mongoose=require('mongoose');
const SECRET=process.env.JWT_SECRET||'change-this-secret',PORT=process.env.PORT||3000;
const MONGO_URI=process.env.MONGO_URI||'mongodb://127.0.0.1:27017/civicconnect';
const uid=()=>Math.random().toString(36).slice(2,10);

// ---- MongoDB models (visible in Compass: database "civicconnect")
const opt={id:false,versionKey:false};
const User=mongoose.model('User',new mongoose.Schema({id:{type:String,default:uid,index:true},name:String,email:{type:String,unique:true},phone:String,
 role:String,department:String,hash:String},opt));
const Complaint=mongoose.model('Complaint',new mongoose.Schema({id:{type:String,index:true},citizenId:String,title:String,description:String,category:String,
 department:String,priority:String,status:String,escalation:Number,reports:Number,lat:Number,lng:Number,address:String,image:String,
 followers:[String],createdAt:Number,timeline:[{_id:false,at:Number,text:String}]},opt));
const w=f=>(req,res,next)=>Promise.resolve(f(req,res,next)).catch(e=>res.status(500).json({error:e.message}));

// ---- Departments & AI-style classifier (keyword scoring; swap for an ML/LLM model later)
const CATS={
 roads:{dept:'Public Works',kw:['road','pothole','crack','bridge','footpath','traffic','सड़क','गड्ढा']},
 electricity:{dept:'Electricity Board',kw:['electric','power','wire','transformer','outage','voltage','बिजली','तार']},
 water:{dept:'Water Supply',kw:['water','pipe','leak','tap','supply','contaminated','पानी','नल']},
 sanitation:{dept:'Sanitation',kw:['garbage','waste','trash','dump','toilet','smell','कचरा','गंदगी']},
 drainage:{dept:'Drainage',kw:['drain','sewer','overflow','manhole','flood','waterlogging','नाली','सीवर']},
 streetlight:{dept:'Street Lighting',kw:['streetlight','street light','lamp','dark','bulb','light','बत्ती']}};
const URGENT=['urgent','danger','accident','live wire','fire','flood','injured','hospital','school','sparking','open manhole','खतरा','आग'];
function classify(text){
 const s=(text||'').toLowerCase();let best='sanitation',bs=0;
 for(const[c,v]of Object.entries(CATS)){const n=v.kw.filter(k=>s.includes(k)).length;if(n>bs){bs=n;best=c}}
 const u=URGENT.filter(k=>s.includes(k)).length;
 return{category:best,department:CATS[best].dept,priority:u>=2?'critical':u===1?'high':'medium',confidence:bs?Math.min(1,.5+bs*.2):.3};
}
const dist=(a,b)=>{const R=6371000,r=x=>x*Math.PI/180,dLa=r(b.lat-a.lat),dLo=r(b.lng-a.lng);
 const h=Math.sin(dLa/2)**2+Math.cos(r(a.lat))*Math.cos(r(b.lat))*Math.sin(dLo/2)**2;return 2*R*Math.asin(Math.sqrt(h))};
const toks=t=>new Set((t||'').toLowerCase().split(/\W+/).filter(w=>w.length>3));
const jac=(a,b)=>{const i=[...a].filter(x=>b.has(x)).length;return i/(a.size+b.size-i||1)};
async function findDuplicate(c){
 const open=await Complaint.find({status:{$ne:'resolved'},category:c.category});
 return open.find(o=>(o.lat!=null&&c.lat!=null&&dist(o,c)<100)||jac(toks(o.description),toks(c.description))>0.6);
}

// ---- App
const app=express();app.use(express.json());
const upload=multer({storage:multer.diskStorage({destination:path.join(__dirname,'uploads'),
 filename:(r,f,cb)=>cb(null,uid()+path.extname(f.originalname).toLowerCase().replace(/[^.\w]/g,''))}),
 limits:{fileSize:5e6},fileFilter:(r,f,cb)=>cb(null,/^image\//.test(f.mimetype))});
app.use('/uploads',express.static(path.join(__dirname,'uploads')));
app.use(express.static(path.join(__dirname,'public')));
const auth=(...roles)=>async(req,res,next)=>{
 try{const u=jwt.verify((req.headers.authorization||'').replace('Bearer ',''),SECRET);
  req.user=await User.findOne({id:u.id});if(!req.user||(roles.length&&!roles.includes(req.user.role)))throw 0;next()}
 catch{res.status(401).json({error:'Unauthorized'})}};
const pub=u=>({id:u.id,name:u.name,email:u.email,role:u.role,department:u.department});
const token=u=>jwt.sign({id:u.id},SECRET,{expiresIn:'7d'});
const scope=u=>u.role==='admin'?{}:u.role==='officer'?{department:u.department}:{followers:u.id};

app.post('/api/auth/register',w(async(req,res)=>{
 const{name,email,password,phone}=req.body||{};
 if(!name||!/^\S+@\S+\.\S+$/.test(email||'')||(password||'').length<6)return res.status(400).json({error:'Valid name, email and 6+ char password required'});
 if(await User.exists({email:email.toLowerCase()}))return res.status(409).json({error:'Email already registered'});
 const u=await User.create({name,email:email.toLowerCase(),phone,role:'citizen',hash:bcrypt.hashSync(password,10)});
 res.json({token:token(u),user:pub(u)});
}));
app.post('/api/auth/login',w(async(req,res)=>{
 const u=await User.findOne({email:(req.body.email||'').toLowerCase()});
 if(!u||!bcrypt.compareSync(req.body.password||'',u.hash))return res.status(401).json({error:'Invalid email or password'});
 res.json({token:token(u),user:pub(u)});
}));
app.get('/api/me',auth(),(req,res)=>res.json(pub(req.user)));
app.post('/api/classify',auth(),(req,res)=>res.json(classify(req.body.text)));

app.post('/api/complaints',auth('citizen'),upload.single('image'),w(async(req,res)=>{
 const b=req.body;if(!b.description||b.description.length<5)return res.status(400).json({error:'Please describe the issue'});
 const ai=classify((b.title||'')+' '+b.description);
 const cat=CATS[b.category]?b.category:ai.category;
 const c=new Complaint({id:'CC-'+Date.now().toString(36).toUpperCase(),citizenId:req.user.id,title:b.title||'',description:b.description,
  category:cat,department:CATS[cat].dept,priority:ai.priority,status:'submitted',escalation:0,reports:1,
  lat:b.lat?+b.lat:undefined,lng:b.lng?+b.lng:undefined,address:b.address||'',image:req.file?'/uploads/'+req.file.filename:null,
  followers:[req.user.id],createdAt:Date.now(),timeline:[{at:Date.now(),text:`Submitted. AI routed to ${CATS[cat].dept} (${ai.priority} priority).`}]});
 const dup=await findDuplicate(c);
 if(dup){dup.reports++;if(!dup.followers.includes(req.user.id))dup.followers.push(req.user.id);
  dup.timeline.push({at:Date.now(),text:'Another citizen reported the same issue.'});await dup.save();
  return res.json({duplicate:true,complaint:dup});}
 await c.save();res.json({duplicate:false,complaint:c});
}));
app.get('/api/complaints',auth(),w(async(req,res)=>res.json(await Complaint.find(scope(req.user)).sort({createdAt:-1}))));
app.get('/api/track/:id',w(async(req,res)=>{
 const c=await Complaint.findOne({id:req.params.id.toUpperCase()});
 c?res.json({id:c.id,category:c.category,department:c.department,status:c.status,timeline:c.timeline}):res.status(404).json({error:'Not found'});
}));
app.patch('/api/complaints/:id',auth('officer','admin'),w(async(req,res)=>{
 const c=await Complaint.findOne({id:req.params.id});
 if(!c||(req.user.role==='officer'&&c.department!==req.user.department))return res.status(404).json({error:'Not found'});
 const{status,note}=req.body;
 if(['submitted','assigned','in_progress','resolved'].includes(status))c.status=status;
 c.timeline.push({at:Date.now(),text:`${req.user.name}: status ${c.status}${note?' — '+note:''}`});await c.save();res.json(c);
}));
app.get('/api/stats',auth('officer','admin'),w(async(req,res)=>{
 const list=await Complaint.find(scope(req.user));
 const by=k=>list.reduce((m,c)=>(m[c[k]]=(m[c[k]]||0)+1,m),{});
 res.json({total:list.length,byStatus:by('status'),byCategory:by('category'),escalated:list.filter(c=>c.escalation>0).length,
  hotspots:list.filter(c=>c.reports>=3).map(c=>({id:c.id,category:c.category,reports:c.reports,address:c.address}))});
}));

// ---- Auto-escalation: unresolved past SLA => raise priority & level
const SLA={critical:4,high:24,medium:72};const H=36e5;
setInterval(async()=>{try{const now=Date.now();
 for(const c of await Complaint.find({status:{$ne:'resolved'}})){
  if(now-c.createdAt>(SLA[c.priority]||72)*H*(c.escalation+1)){c.escalation++;c.priority='critical';
   c.timeline.push({at:now,text:`Auto-escalated to level ${c.escalation} (SLA breached).`});await c.save()}}}catch(e){console.error(e.message)}},6e4*10);

// ---- Seed + start
(async()=>{
 try{await mongoose.connect(MONGO_URI,{serverSelectionTimeoutMS:5000})}
 catch(e){console.error('\nCould not connect to MongoDB at '+MONGO_URI+'\nStart MongoDB (or set MONGO_URI to an Atlas string) and retry.\n'+e.message);process.exit(1)}
 if(!await User.countDocuments()){
  const mk=(name,email,pw,role,department)=>({name,email,role,department,hash:bcrypt.hashSync(pw,8)});
  await User.insertMany([mk('Administrator','admin@civic.gov','Admin@123','admin'),
   ...Object.entries(CATS).map(([c,v])=>mk(v.dept+' Officer',c+'@civic.gov','Officer@123','officer',v.dept))]);
  console.log('Seeded admin and officer accounts');}
 app.listen(PORT,()=>console.log('CivicConnect on http://localhost:'+PORT+'  |  MongoDB: '+MONGO_URI));
})();
