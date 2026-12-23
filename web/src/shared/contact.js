let phone='528334318725'
export function setPhone(number){
  if(/^\d{10,15}$/.test(number))phone=number
}
export const whatsapp=()=>'https://wa.me/'+phone
