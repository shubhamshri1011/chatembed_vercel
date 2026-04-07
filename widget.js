const style = document.createElement("style");
style.innerHTML = `
#ee-root * { box-sizing:border-box; font-family:Inter,system-ui; }

#ee-root {
  position:fixed;
  bottom:20px;
  right:20px;
  z-index:999999;
}

/* BUTTON */
#ee-btn {
  width:58px;
  height:58px;
  border-radius:50%;
  background:linear-gradient(135deg,#4F8EF7,#6C63FF);
  border:none;
  cursor:pointer;
  box-shadow:0 8px 25px rgba(79,142,247,.4);
}

/* CHAT BOX */
#ee-box {
  position:absolute;
  bottom:75px;
  right:0;
  width:340px;
  height:480px;
  background:#fff;
  border-radius:18px;
  display:flex;
  flex-direction:column;
  overflow:hidden;
  box-shadow:0 20px 60px rgba(0,0,0,.2);
}

/* HEADER */
#ee-header {
  background:linear-gradient(135deg,#4F8EF7,#6C63FF);
  color:#fff;
  padding:14px;
  font-weight:600;
  display:flex;
  justify-content:space-between;
}

/* MESSAGES */
#ee-messages {
  flex:1;
  padding:14px;
  background:#f7f8fa;
  overflow-y:auto;
}

/* MESSAGE COMMON */
.msg {
  padding:10px 14px;
  border-radius:16px;
  margin:10px 0;
  max-width:75%;
  font-size:13px;
}

/* BOT MESSAGE */
.bot {
  background:#ffffff;
  color:#222;
  box-shadow:0 2px 8px rgba(0,0,0,.08);
}

/* USER MESSAGE */
.user {
  background:linear-gradient(135deg,#4F8EF7,#6C63FF);
  color:#fff;
  margin-left:auto;
}

/* INPUT AREA */
#ee-input {
  display:flex;
  padding:12px;
  border-top:1px solid #eee;
}

/* INPUT */
#ee-text {
  flex:1;
  padding:10px 14px;
  border-radius:25px;
  border:1px solid #ddd;
  background:#f5f7fb;
}

/* SEND BUTTON */
#ee-send {
  margin-left:8px;
  width:38px;
  height:38px;
  border-radius:50%;
  border:none;
  background:linear-gradient(135deg,#4F8EF7,#6C63FF);
  color:#fff;
  cursor:pointer;
}

/* MOBILE */
@media(max-width:480px){
  #ee-box{
    width:95vw;
    right:0;
  }
}
`;
document.head.appendChild(style);
