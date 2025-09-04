cpp
// Include necessary libraries
#include <Arduino.h>

// Pin definitions
const int moisturePin = A0;     // Analog pin for soil moisture sensor
const int motorPin = 9;         // Digital pin for DC motor (via relay or transistor)
const int threshold = 400;      // Moisture threshold (adjust based on calibration)

void setup() {
  Serial.begin(9600);
  pinMode(motorPin, OUTPUT);
  digitalWrite(motorPin, LOW);  // Motor is off initially
}

void loop() {
  int moistureValue = analogRead(moisturePin);
  Serial.print("Moisture Level: ");
  Serial.println(moistureValue);

  if (moistureValue < threshold) {
    // Soil is dry, turn ON motor (water pump)
    digitalWrite(motorPin, HIGH);
    Serial.println("Motor ON: Watering the plant.");
  } else {
    // Soil is wet enough, turn OFF motor
    digitalWrite(motorPin, LOW);
    Serial.println("Motor OFF: Soil is moist.");
  }

  delay(2000); // Wait 2 seconds before next reading
}
