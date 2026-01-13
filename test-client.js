const WebSocket = require("ws");

const CHARGE_POINT_ID = "TEST_CP_001";
const SERVER_URL = `ws://localhost:8080/ocpp/${CHARGE_POINT_ID}`;

let messageIdCounter = 1;
let ws;

function generateMessageId() {
  return `${Date.now()}-${messageIdCounter++}`;
}

function sendMessage(action, payload) {
  const message = [2, generateMessageId(), action, payload];

  console.log("\n📤 Sending:", action);
  console.log(JSON.stringify(message, null, 2));
  ws.send(JSON.stringify(message));
}

ws = new WebSocket(SERVER_URL);

ws.on("open", () => {
  console.log("✅ Connected to OCPP Server");
  console.log(`📍 Charge Point ID: ${CHARGE_POINT_ID}\n`);

  setTimeout(() => {
    sendMessage("BootNotification", {
      chargePointVendor: "TestVendor",
      chargePointModel: "TestModel-v1",
      chargePointSerialNumber: "SN-12345",
      firewareVersion: "1.0.0",
      iccid: "89012345678901234567",
      imsi: "123456789012345",
    });
  }, 500);

  setTimeout(() => {
    sendMessage("Heartbeat", {});
  }, 3000);

  setTimeout(() => {
    sendMessage("SattusNotification", {
      connectorId: 0,
      errorCode: "NoError",
      status: "Available",
    });
  }, 5000);

  setTimeout(() => {
    sendMessage("Authorize", {
      idTag: "RFID001",
    });
  }, 7000);

  setTimeout(() => {
    sendMessage("StartTransaction", {
      connectorId: 1,
      idTag: "RFID001",
      meterStart: 0,
      timestamp: new Date().toISOString(),
    });
  }, 9000);

  setTimeout(() => {
    sendMessage("MeterValues", {
      connectorId: 1,
      transactionId: 1,
      meterValue: [
        {
          timestamp: new Date().toISOString(),
          sampledValue: [
            {
              value: "1500",
              measurand: "Energy.Active.Import.Register",
              unit: "Wh",
            },
            {
              value: "7200",
              measurand: "Power.Active.Import",
              unit: "W",
            },
          ],
        },
      ],
    });
  }, 12000);

  setTimeout(() => {
    sendMessage("StopTransaction", {
      transactionId: 1,
      meterStop: 5000,
      timestamp: new Date().toISOString(),
      reason: "Local",
    });
  }, 15000);

  setTimeout(() => {
    console.log("\n✅ All tests completed!");
    console.log("💡 Check your database to see the stored data");
    ws.close();
  }, 18000);
});

ws.on("message", (data) => {
  const message = JSON.parse(data.toString());
  console.log("📥 Received:", message[0] === 3 ? "CALLRESULT" : "CALLERROR");
  console.log(JSON.stringify(message, null, 2));
});

ws.on("close", () => {
  console.log("\n🔌 Disconnected from OCPP Server");
  process.exit(0);
});

ws.on("error", (error) => {
  console.error("❌ WebSocket Error:", error.message);
  process.exit(1);
});
