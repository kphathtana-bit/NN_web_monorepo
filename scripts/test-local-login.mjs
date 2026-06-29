// Use global fetch

async function testLocalLogin() {
  console.log("Calling local login API at http://localhost:5000/api/auth/login...");
  try {
    const res = await fetch("http://localhost:5000/api/auth/login", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        email: "khampongptn08@gmail.com",
        password: "Kp123456789^_^"
      })
    });
    
    console.log("Response Status:", res.status);
    const body = await res.text();
    console.log("Response Body:", body);
  } catch (err) {
    console.error("❌ Request to local login API failed:", err.message);
  }
}

testLocalLogin();
