// test-client.js - Simple OCPP 1.6 Test Client
// Run with: node test-client.js

const WebSocket = require("ws");

const CHARGE_POINT_ID = "TEST_CP_001";
const SERVER_URL = `ws://localhost:8080/ocpp/${CHARGE_POINT_ID}`;

let messageIdCounter = 1;
let ws;

function generateMessageId() {
  return `${Date.now()}-${messageIdCounter++}`;
}

function sendMessage(action, payload) {
  const message = [
    2, // CALL
    generateMessageId(),
    action,
    payload,
  ];

  console.log("\n📤 Sending:", action);
  console.log(JSON.stringify(message, null, 2));
  ws.send(JSON.stringify(message));
}

// Connect to OCPP Server
ws = new WebSocket(SERVER_URL);

ws.on("open", () => {
  console.log("✅ Connected to OCPP Server");
  console.log(`📍 Charge Point ID: ${CHARGE_POINT_ID}\n`);

  // Step 1: Send BootNotification
  setTimeout(() => {
    sendMessage("BootNotification", {
      chargePointVendor: "TestVendor",
      chargePointModel: "TestModel-v1",
      chargePointSerialNumber: "SN-12345",
      firmwareVersion: "1.0.0",
      iccid: "89012345678901234567",
      imsi: "123456789012345",
    });
  }, 500);

  // Step 2: Send Heartbeat (after 3 seconds)
  setTimeout(() => {
    sendMessage("Heartbeat", {});
  }, 3000);

  // Step 3: Send StatusNotification (after 5 seconds)
  setTimeout(() => {
    sendMessage("StatusNotification", {
      connectorId: 0, // 0 = charge point, 1+ = connectors
      errorCode: "NoError",
      status: "Available",
    });
  }, 5000);

  // Step 4: Send Authorize (after 7 seconds)
  setTimeout(() => {
    sendMessage("Authorize", {
      idTag: "RFID001", // This is in your seed data
    });
  }, 7000);

  // Step 5: Start Transaction (after 9 seconds)
  setTimeout(() => {
    sendMessage("StartTransaction", {
      connectorId: 1,
      idTag: "RFID001",
      meterStart: 0,
      timestamp: new Date().toISOString(),
    });
  }, 9000);

  // Step 6: Send MeterValues (after 12 seconds)
  setTimeout(() => {
    sendMessage("MeterValues", {
      connectorId: 1,
      transactionId: 1, // Assuming this is transaction ID 1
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

  // Step 7: Stop Transaction (after 15 seconds)
  setTimeout(() => {
    sendMessage("StopTransaction", {
      transactionId: 1,
      meterStop: 5000,
      timestamp: new Date().toISOString(),
      reason: "Local",
    });
  }, 15000);

  // Disconnect after all tests (after 18 seconds)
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
