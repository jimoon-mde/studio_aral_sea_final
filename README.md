# Aral Sea Water Resource Simulation

An interactive Agent-Based Model (ABM) simulation of water resource management in the Aral Sea region, built with p5.js. This application visualizes the complex dynamics between six Central Asian countries competing for limited water resources from the Syr Darya and Amu Darya rivers.

## 🌊 Overview

The Aral Sea, once one of the world's largest lakes, has dramatically shrunk due to water diversion for agriculture. This simulation models the strategic interactions between Kazakhstan, Uzbekistan, Turkmenistan, Kyrgyzstan, Tajikistan, and Afghanistan as they manage shared water resources.

## ✨ Features

- **Interactive Agent-Based Modeling**: Each country is represented as an agent with strategic decision-making capabilities
- **Real Geographic Data**: Uses actual country boundaries and river systems from GeoJSON files
- **Dynamic Water Flow Visualization**: 
  - Blue particles show water inflow from rivers to the Aral Sea
  - Colored triangles represent water outflow from the sea to countries
- **Strategy Evolution**: Countries can choose between cooperative and competitive strategies
- **Environmental Factors**: Includes evaporation, water scarcity penalties, and resource depletion
- **Real-time Parameter Adjustment**: Modify simulation parameters while the simulation runs
- **Multiple View Modes**: Standard and isometric map projections

## 🚀 Quick Start

### Option 1: Direct File Opening
1. Download or clone this repository
2. Open `index.html` in a modern web browser
3. The simulation will start automatically

### Option 2: Local Server (Recommended)
1. Navigate to the project directory in your terminal
2. Start a local server:
   ```bash
   # Using Python 3
   python3 -m http.server 8000
   
   # Using Python 2
   python -m SimpleHTTPServer 8000
   
   # Using Node.js (if you have it installed)
   npx serve .
   ```
3. Open your browser and go to `http://localhost:8000`

## 🎮 How to Use

### Controls
- **Sliders**: Adjust simulation parameters in real-time
- **Pause/Run**: Control simulation execution
- **Step**: Advance simulation one step at a time (when paused)
- **Reset**: Restart simulation with current parameters

### Key Parameters

#### Water System
- **Q (Inflow)**: River inflow rate to the Aral Sea (0-300)
- **E (Evaporation)**: Water loss due to evaporation (0-300)
- **Wmax**: Maximum water level capacity (1000-8000)
- **W0**: Initial water level (500-6000)

#### Strategy Parameters
- **Coop Benefit**: Rewards for cooperative behavior (0-80)
- **Defect Penalty**: Costs for competitive behavior (0-80)
- **c (Coop Take)**: Water extraction amount for cooperators (0-120)
- **d (Defect Take)**: Water extraction amount for defectors (0-160)
- **κ (Coop Cost)**: Cost of cooperation (0-80)

#### Evolution Parameters
- **λ (Scarcity)**: Water scarcity penalty sensitivity (0-4)
- **β (Selection)**: Social learning strength (0-6)
- **μ (Mutation)**: Strategy mutation rate (0-0.2)

### Country Strategy Selection
For each country, you can set their strategy to:
- **Auto**: Strategy evolves based on payoffs and social learning
- **Coop**: Always cooperative (sustainable water use)
- **Defect**: Always competitive (maximize short-term gains)

### Visualization Options
- **Show Borders**: Toggle country boundary display
- **Show Rivers**: Toggle river path visualization
- **Show Radius Ring**: Toggle water level indicator ring
- **Move Outflow Triangles**: Toggle animated particle movement
- **Isometric View**: Switch to isometric map projection

## 📊 Understanding the Visualization

### Visual Elements
- **Blue Particles**: Water flowing from rivers (Syr Darya and Amu Darya) into the Aral Sea
- **Colored Triangles**: Water flowing from the Aral Sea to each country
- **Water Level Bar**: Current water level in the Aral Sea (right side)
- **History Graph**: Water level changes over time (bottom left)
- **Utilization Bars**: Water usage intensity by each country

### Country Colors
- **Kazakhstan**: Gray (#62676B)
- **Uzbekistan**: Green (#AABF56)
- **Turkmenistan**: Teal (#0A7373)
- **Kyrgyzstan**: Orange (#EDAA25)
- **Tajikistan**: Pink (#FF0060)
- **Afghanistan**: Light Gray (#E5E3D6)

## 🗂️ File Structure

```
aral-sea-abm-simulation/
├── index.html              # Main HTML file
├── styles.css              # CSS styling
├── aral-abm.js            # Main p5.js simulation code
├── package.json           # Project configuration
├── README.md              # This file
├── aral.txt               # Aral Sea boundary data (GeoJSON)
├── KAZ_b.txt              # Kazakhstan boundary data
├── UZB_b.txt              # Uzbekistan boundary data
├── TKM_b.txt              # Turkmenistan boundary data
├── KGS_b.txt              # Kyrgyzstan boundary data
├── TJK_b.txt              # Tajikistan boundary data
└── AFG_b.txt              # Afghanistan boundary data
```

## 🔧 Technical Details

### Dependencies
- **p5.js**: Creative coding library for visualization
- **Modern Web Browser**: Chrome, Firefox, Safari, or Edge

### Browser Compatibility
- Chrome 60+
- Firefox 55+
- Safari 12+
- Edge 79+

### Performance Notes
- The simulation runs at 60 FPS by default
- Particle count is limited to 6000 for optimal performance
- Geographic data is loaded asynchronously

## 🎓 Educational Use

This simulation is designed for educational purposes to help understand:
- **Tragedy of the Commons**: How individual rational decisions can lead to collective harm
- **Game Theory**: Strategic interactions in resource management
- **Environmental Systems**: Complex feedback loops in ecological systems
- **Geographic Information Systems**: Spatial data visualization
- **Agent-Based Modeling**: Emergent behavior from simple rules

## 🤝 Contributing

Contributions are welcome! Please feel free to:
- Report bugs or issues
- Suggest new features
- Improve documentation
- Add new visualization modes
- Enhance the simulation model

## 📄 License

This project is licensed under the MIT License - see the package.json file for details.

## 🙏 Acknowledgments

- Geographic data sources for Central Asian boundaries
- p5.js community for the excellent creative coding library
- Environmental research on the Aral Sea crisis
- Game theory and agent-based modeling research

## 📞 Support

If you encounter any issues or have questions:
1. Check the browser console for error messages
2. Ensure all geographic data files are present
3. Try refreshing the page or clearing browser cache
4. Make sure you're using a modern web browser

---

**Note**: This is an educational simulation and should not be used for actual policy decisions. The model is simplified for demonstration purposes.
