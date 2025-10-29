# Teams AI Meeting Assistant - Microsoft Teams App

This application has been re-architected to function as a Microsoft Teams meeting app. It provides a user interface for configuring the assistant, viewing analysis, and generating post-meeting reports directly within the Teams environment.

## Key Architectural Change: Bot Requirement

For security and privacy reasons, a web application running in a Teams meeting tab cannot directly access the meeting's audio stream from all participants. 

To enable live transcription, a **server-side Bot** is required. This bot must:
1. Be registered on Microsoft Azure.
2. Use the Microsoft Graph Communications API to join meetings.
3. Receive the live audio stream from the meeting.
4. Process the audio with an AI service (like Gemini Live).
5. Stream the resulting transcript back to this frontend application (e.g., via WebSockets).

**The current frontend simulates this live transcript feed for demonstration purposes.** All in-meeting analysis features are fully functional using this simulated data.

## How to Sideload and Test the App

To test this application in Microsoft Teams, you need to create an app package and upload it to your Teams tenant.

### 1. Create the App Package

The Teams app package is a `.zip` file containing the following:
- `manifest.json` (provided in this project)
- A `color.png` icon (e.g., 192x192 pixels)
- An `outline.png` icon (e.g., 32x32 pixels, transparent background)

**Steps:**
1. Create two icons for your app. You can use any image editor.
2. Place `manifest.json`, `color.png`, and `outline.png` into a new folder.
3. Zip the contents of the folder. **Do not zip the folder itself.** The manifest file must be at the root of the zip archive.

### 2. Sideload the App in Teams

You must have administrator permissions or have sideloading enabled for your account.

1. Open the Microsoft Teams desktop client.
2. Go to the **Apps** section from the left-hand rail.
3. Click on **Manage your apps** > **Upload an app**.
4. Choose **Upload a custom app**.
5. Select the `.zip` file you created.

### 3. Using the App in a Meeting

1. **Create a new meeting** in your Teams Calendar.
2. After creating it, open the meeting details.
3. Click the `+` (Add a tab) button at the top.
4. Search for your newly uploaded "Teams AI Meeting Assistant" and add it.
5. You will be presented with the **configuration screen (Lobby)**. Set your preferences and click **Save**.
6. **Start the meeting**. You will see an icon for your app in the meeting's top bar.
7. Click the app icon to open the **in-meeting side panel (MeetingView)**. You will see the simulated live transcript and can use the analysis chat panel.
8. After the meeting ends, you can return to the meeting details in your calendar, where the app tab will now show the **post-meeting report (ReportView)**.
