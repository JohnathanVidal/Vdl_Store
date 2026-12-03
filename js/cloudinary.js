/* Subida directa a Cloudinary con preset unsigned */
async function uploadImages(files){
  return Promise.all([...files].map(async f=>{
    if(!/^image\/(jpeg|png|webp|gif)$/.test(f.type)||f.size>5e6)throw new Error('Solo imágenes JPG, PNG o WEBP de máximo 5 MB');const fd=new FormData();fd.append('file',f);fd.append('upload_preset','vdl_store_products');
    const r=await fetch('https://api.cloudinary.com/v1_1/dbdkdszoe/image/upload',{method:'POST',body:fd});
    const j=await r.json();if(!j.secure_url)throw new Error(j.error?.message||'Error al subir');
    return j.secure_url;
  }));
}
