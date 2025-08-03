const log = (msg) => {
  const out = document.getElementById("log");
  out.textContent += `\n${msg}`;
  out.scrollTop = out.scrollHeight;
};

document.getElementById("runBtn").onclick = async () => {
  const input = document.getElementById("searchInput").value.trim();
  if (!input) return alert("Enter a topic to search.");

  const query = `${input}\n\nSearch the internet for newly released books about this topic on vendor/publisher websites. Return MARC21 (.mrc).`;

  log("🧵 Creating thread...");

  try {
    const headers = {
      "Content-Type": "application/json",
      "Authorization": "Bearer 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",
      "OpenAI-Beta": "assistants=v2"
    };

    const threadRes = await fetch("https://api.openai.com/v1/threads", {
      method: "POST", headers
    });
    const thread = await threadRes.json();
    if (!thread.id) throw new Error("Failed to create thread: " + JSON.stringify(thread));
    log("💬 Sending message...");

    await fetch(`https://api.openai.com/v1/threads/${thread.id}/messages`, {
      method: "POST",
      headers,
      body: JSON.stringify({ role: "user", content: query })
    });

    log("▶️ Starting run...");
    const runRes = await fetch(`https://api.openai.com/v1/threads/${thread.id}/runs`, {
      method: "POST",
      headers,
      body: JSON.stringify({ assistant_id: "asst_TfurmecYMDtppRzVXftWoMaU" })
    });

    const run = await runRes.json();
    let status = "queued";
    let tries = 0;
    while (status !== "completed") {
      const check = await fetch(`https://api.openai.com/v1/threads/${thread.id}/runs/${run.id}`, { headers }).then(r => r.json());
      status = check.status;
      log(`🔁 Try ${++tries}: ${status}`);
      if (status === "failed") throw new Error("Run failed.");
      await new Promise(r => setTimeout(r, 2000));
    }

    const msg = await fetch(`https://api.openai.com/v1/threads/${thread.id}/messages`, { headers }).then(r => r.json());
    const marc = msg.data?.[0]?.content?.[0]?.text?.value || "";

    const blob = new Blob([marc], { type: 'application/marc' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "catalog_record.mrc";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    log("✅ Done! File downloaded.");

  } catch (err) {
    log("❌ " + err.message);
    console.error(err);
  }
};
