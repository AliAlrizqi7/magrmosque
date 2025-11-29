import React, { useEffect } from "react";
import { autoCompleteEvents, checkAndGenerateRecurringEvents } from "./EventAutomationService";

// Background service component for event automation
export default function AutomationScheduler() {
  useEffect(() => {
    let interval;

    const runAutomation = async () => {
      try {
        console.log("Running event automation...");
        
        // Auto-complete past events
        const completedCount = await autoCompleteEvents();
        console.log(`Auto-completed ${completedCount} events`);
        
        // Generate recurring event instances
        const generatedCount = await checkAndGenerateRecurringEvents();
        console.log(`Generated ${generatedCount} recurring event instances`);
      } catch (error) {
        // Silently handle errors - service should not break the app
        console.log("Event automation error:", error.message);
      }
    };

    // Run automation immediately on mount
    runAutomation();

    // Run automation every hour
    interval = setInterval(() => {
      runAutomation();
    }, 60 * 60 * 1000); // 1 hour

    return () => {
      if (interval) clearInterval(interval);
    };
  }, []);

  // This component doesn't render anything
  return null;
}