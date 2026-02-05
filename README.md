# KONE Lift Dashboard

A high-performance, real-time elevator monitoring and control dashboard built for KONE API integration. This project provides a pixel-perfect visualization of elevator shafts, real-time status updates via WebSockets, and a robust test harness for simulating traffic.

![Dashboard Preview](https://via.placeholder.com/800x450.png?text=KONE+Lift+Dashboard+Preview)

## 🚀 Key Features

- **Real-time Visualization**: Watch lift cars move between floors with smooth, state-driven animations.
- **Advanced Call Implementation**:
  - **Landing Calls**: Up/Down requests from any floor.
  - **Car Calls**: Destination selection via a compact popover grid.
- **Dynamic Activity Log**: Real-time logging of system events, call acknowledgments, and API errors.
- **Dual-Sided Floor Support**: Handle complex building configurations including Front and Rear deck access.
- **Building Inventory**: Automatic fetching and selection of building configurations from the KONE REST API.
- **Test Mode Harness**: Simulate elevator behavior and API responses without needing a live building connection.

## 🛠 Tech Stack

- **Core**: React 18+, Vite
- **UI Framework**: Material UI (MUI) 6+
- **Icons**: MUI Icons
- **State Management**: React Context API + Reducer pattern
- **Communication**: WebSockets (KONE Monitor API) & REST (KONE Inventory API)

## 📦 Getting Started

### Prerequisites

- Node.js 20.19+ or 22.12+ (Recommended)
- A KONE Developer account with API credentials

### Installation

1. Clone the repository:
   ```bash
   git clone https://github.com/your-repo/kone-lift-dashboard.git
   cd kone-lift-dashboard
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Create a `.env` file in the root directory:
   ```env
   VITE_KONE_ACCESS_TOKEN=your_token_here
   ```

4. Start the development server:
   ```bash
   npm run dev
   ```

## 🏗 Architecture

The project follows a clean, modular architecture centered around a global state:

- **`LiftDataContext.jsx`**: Manages the core business logic, API communication, and lift state updates.
- **`WebSocketContext.jsx`**: Handles connection management and message routing for the KONE Monitor API.
- **`liftReducer.js`**: Pure logic for managing lift positions, door states, and active calls.
- **`TestHarnessContext.jsx`**: Orchestrates simulated behavior when "Test Mode" is active.

## 🧪 Development & Testing

You can toggle **Test Mode** in the dashboard header to simulate API responses. This allows you to:
- Test landing/car call logic without a live token.
- Verify floor layout and shaft rendering.
- Debug UI responsiveness under various building configurations.

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request or open an issue for discussion.

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.
