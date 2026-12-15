export const makeId=()=>Date.now()+Math.floor(Math.random()*1000);
export const shortHash=()=>{const h='0123456789abcdef';let a='',b='';for(let i=0;i<8;i++)a+=h[Math.floor(Math.random()*16)];for(let i=0;i<4;i++)b+=h[Math.floor(Math.random()*16)];return `${a}...${b}`};
export const formatTimestamp=(iso:string)=>{const d=new Date(iso);if(Date.now()-d.getTime()<60000)return 'Just now';return new Intl.DateTimeFormat('en-US',{hour:'numeric',minute:'2-digit'}).format(d)};
