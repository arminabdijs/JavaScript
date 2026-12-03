window.addEventListener('load', () => {
  let DBOpenReq = indexedDB.open('virabytecode', 1);

  DBOpenReq.addEventListener("error",(err)=>{
    console.warn('Error : ',err);

  })
  DBOpenReq.addEventListener("success",(event)=>{
    console.log('Success : ',event);

  })
});
