
# Gemini Sentiment Analysis App

This repository contains the complete source code and setup instructions for the **Gemini Sentiment Analysis Dashboard**. The app analyzes text sentiment (Positive, Negative, Neutral) using the Gemini API and provides confidence scores, explanations, and keyword extraction.

---

## Features

- Analyze multiple texts at once (text input or file upload).  
- Outputs sentiment classification, confidence score, keywords, and explanation.  
- Export results as CSV, JSON, or PDF.  
- Responsive and interactive dashboard built with React.  

---

## Setup Instructions

### Prerequisites

- Node.js (v18 or higher recommended)  
- npm (comes with Node.js)  
- Gemini API key

### Installation

1. Clone this repository:

```bash
git clone https://github.com/your-username/Gemini_Sentiment_App.git
cd Gemini_Sentiment_App
````

2. Install dependencies:

```bash
npm install
```

3. Add your Gemini API key:

* Open `App.jsx`
* Replace `const apiKey = ""` with your actual Gemini API key.

```javascript
const apiKey = "YOUR_GEMINI_API_KEY";
```

### Running the App

Start the development server:

```bash
npm start
```

* Open your browser at `http://localhost:3000`
* Enter texts or upload a file to analyze sentiment.

### Build for Production

```bash
npm run build
```

* The optimized production build will be in the `build/` folder.

---

## Notes

* Ensure all texts are in UTF-8 format for accurate analysis.
* API rate limits may apply; handle 429 responses accordingly.
* PDF export requires `html2canvas` and `jsPDF` libraries included in your project.

---

## License

This project is for educational purposes. Modify and use at your own discretion.


