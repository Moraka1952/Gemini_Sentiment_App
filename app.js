import React, { useState, useEffect } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Cell } from 'recharts';


// The main App component that contains all the dashboard logic and UI.
const App = () => {
  // State for the raw text input.
  const [inputText, setInputText] = useState('');
  // State for the results of the sentiment analysis for all texts.
  const [analysisResults, setAnalysisResults] = useState([]);
  // State for the loading status.
  const [loading, setLoading] = useState(false);
  // State for any error messages.
  const [error, setError] = useState(null);


  /**
   * Clears all analysis results and errors.
   */
  const clearResults = () => {
    setAnalysisResults([]);
    setError(null);
  };


  /**
   * Analyzes a batch of texts using the Gemini API.
   * @param {string[]} textsToAnalyze - An array of strings to analyze.
   */
  const analyzeSentimentBatch = async (textsToAnalyze) => {
    clearResults();
    const nonEmptyTexts = textsToAnalyze.filter(text => text.trim() !== '');
    if (nonEmptyTexts.length === 0) {
      setError('Please enter some text or upload a file to analyze.');
      return;
    }


    setLoading(true);


    const prompt = `Analyze the sentiment of the following texts. For each text, provide a 'classification' ('Positive', 'Negative', 'Neutral'), a 'confidence_score' (from 0 to 1), a concise 'explanation', and an array of 'keywords' (up to 5 words) that are most relevant to the sentiment. The output should be a JSON array.
        \n\nTexts: ${JSON.stringify(nonEmptyTexts)}`;


    const payload = {
      contents: [{
        parts: [{ text: prompt }]
      }],
      generationConfig: {
        responseMimeType: "application/json",
        responseSchema: {
          type: "ARRAY",
          items: {
            type: "OBJECT",
            properties: {
              classification: {
                type: "STRING",
                enum: ["Positive", "Negative", "Neutral"]
              },
              confidence_score: {
                type: "NUMBER"
              },
              explanation: {
                type: "STRING"
              },
              keywords: {
                type: "ARRAY",
                items: { type: "STRING" }
              }
            }
          }
        }
      }
    };


    const apiKey = "";
    const apiUrl = https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-05-20:generateContent?key=${apiKey};


    let attempt = 0;
    const maxRetries = 3;
    let finalResult = null;


    while (attempt < maxRetries) {
      try {
        const response = await fetch(apiUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });


        if (!response.ok) {
          if (response.status === 429) {
            const delay = Math.pow(2, attempt) * 1000;
            console.log(Rate limit hit. Retrying in ${delay}ms...);
            await new Promise(res => setTimeout(res, delay));
            attempt++;
            continue;
          }
          throw new Error(API request failed with status: ${response.status});
        }


        const result = await response.json();
        // The API returns a text string of the JSON. We need to parse it.
        const jsonText = result?.candidates?.[0]?.content?.parts?.[0]?.text;
        
        if (jsonText) {
          finalResult = JSON.parse(jsonText);
          // Add the original text to each result object for display.
          finalResult.forEach((res, index) => {
            res.originalText = nonEmptyTexts[index];
          });
        } else {
          throw new Error('No valid JSON text found in API response.');
        }
        break;


      } catch (err) {
        console.error('Error during sentiment analysis:', err);
        setError(Failed to analyze sentiment: ${err.message});
        break;
      } finally {
        setLoading(false);
      }
    }
    setAnalysisResults(finalResult);
  };


  /**
   * Handles file upload and triggers analysis.
   * @param {object} event - The file input event.
   */
  const handleFileUpload = (event) => {
    const file = event.target.files[0];
    if (file) {
      if (file.type && !file.type.startsWith('text/')) {
        setError('Please upload a text file.');
        return;
      }
      const reader = new FileReader();
      reader.onload = async (e) => {
        const text = e.target.result;
        setInputText(text);
        const textsToAnalyze = text.split('\n');
        await analyzeSentimentBatch(textsToAnalyze);
      };
      reader.readAsText(file);
    }
  };


  /**
   * Exports analysis results to CSV format.
   */
  const exportToCSV = () => {
    if (analysisResults.length === 0) {
      setError('No data to export.');
      return;
    }
    const headers = ["Original Text", "Classification", "Confidence Score", "Explanation", "Keywords"];
    const csvContent = analysisResults.map(res => {
      const keywordsString = res.keywords ? res.keywords.join(', ') : '';
      return "${res.originalText.replace(/"/g, '""')}","${res.classification}","${res.confidence_score !== null ? (res.confidence_score * 100).toFixed(2) + '%' : 'N/A'}","${res.explanation.replace(/"/g, '""')}","${keywordsString.replace(/"/g, '""')}";
    }).join('\n');
    const fullCsv = ${headers.join(',')}\n${csvContent};
    const blob = new Blob([fullCsv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'sentiment_analysis_results.csv';
    link.click();
  };


  /**
   * Exports analysis results to JSON format.
   */
  const exportToJSON = () => {
    if (analysisResults.length === 0) {
      setError('No data to export.');
      return;
    }
    const jsonString = JSON.stringify(analysisResults, null, 2);
    const blob = new Blob([jsonString], { type: 'application/json' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'sentiment_analysis_results.json';
    link.click();
  };


  /**
   * Exports analysis results to PDF format using html2canvas and jsPDF.
   * NOTE: The environment must provide these libraries globally (e.g., via script tags).
   */
  const exportToPDF = () => {
    if (analysisResults.length === 0) {
      setError('No data to export.');
      return;
    }
    const input = document.getElementById('results-dashboard');
    if (!input) {
      setError('Could not find dashboard element for PDF export.');
      return;
    }


    if (typeof html2canvas === 'undefined' || typeof jsPDF === 'undefined') {
        setError('html2canvas or jsPDF libraries are not available. PDF export is not supported in this environment.');
        return;
    }


    html2canvas(input, {
      scale: 2,
      useCORS: true,
    }).then(canvas => {
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', 'a4');
      const imgWidth = 210;
      const pageHeight = 295;
      const imgHeight = canvas.height * imgWidth / canvas.width;
      let heightLeft = imgHeight;
      let position = 0;


      pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
      heightLeft -= pageHeight;


      while (heightLeft >= 0) {
        position = heightLeft - imgHeight;
        pdf.addPage();
        pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
        heightLeft -= pageHeight;
      }


      pdf.save('sentiment_analysis_results.pdf');
    }).catch(err => {
        console.error("PDF export failed:", err);
        setError("PDF export failed. Please check the console for details.");
    });
  };


  /**
   * Helper function to get color classes based on sentiment.
   * @param {string} classification - The sentiment classification.
   */
  const getSentimentColor = (classification) => {
    switch (classification) {
      case 'Positive':
        return 'bg-green-100 text-green-700';
      case 'Negative':
        return 'bg-red-100 text-red-700';
      case 'Neutral':
        return 'bg-blue-100 text-blue-700';
      default:
        return 'bg-gray-100 text-gray-700';
    }
  };


  /**
   * Calculates data for the sentiment distribution chart.
   */
  const getChartData = () => {
    const counts = { Positive: 0, Negative: 0, Neutral: 0 };
    analysisResults.forEach(res => {
        if (counts.hasOwnProperty(res.classification)) {
            counts[res.classification]++;
        }
    });


    return [
      { name: 'Positive', count: counts.Positive },
      { name: 'Neutral', count: counts.Neutral },
      { name: 'Negative', count: counts.Negative },
    ];
  };


  /**
   * Helper function to get color for a chart bar based on its name.
   */
  const getBarColor = (name) => {
    switch (name) {
      case 'Positive': return '#22c55e'; // Tailwind green-500
      case 'Neutral': return '#3b82f6'; // Tailwind blue-500
      case 'Negative': return '#ef4444'; // Tailwind red-500
      default: return '#6b7280'; // Gray-500
    }
  };


  return (
    // Updated background to a vibrant purple-to-pink gradient.
    <div className="min-h-screen bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 p-8 flex items-center justify-center">
      <style>
        {`
          @import url('https://fonts.googleapis.com/css2?family=Poppins:wght@400;600;700&display=swap');


          @keyframes fadeIn {
            from { opacity: 0; transform: translateY(20px); }
            to { opacity: 1; transform: translateY(0); }
          }
          .animate-fadeIn {
            animation: fadeIn 0.8s ease-out forwards;
          }


          body, .font-poppins {
            font-family: 'Poppins', sans-serif;
          }
        `}
      </style>
      <div className="w-full max-w-6xl bg-white rounded-xl shadow-2xl p-8 transform-gpu scale-95 transition-transform duration-300 hover:scale-100 font-poppins">
        {/* Updated heading with new name */}
        <h1 className="text-4xl font-extrabold text-gray-900 mb-2 text-center">
          MediMind
        </h1>
        {/* Added the motto with italics */}
        <p className="text-lg text-gray-600 mb-8 text-center italic">
          turning emotions into insights
        </p>


        {/* Text Input Section */}
        <div className="mb-8">
          <label htmlFor="text-input" className="block text-xl font-semibold text-gray-700 mb-2">
            Enter Texts (one per line)
          </label>
          <textarea
            id="text-input"
            rows="10"
            className="w-full p-4 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 transition duration-200 resize-none"
            placeholder="Type each text on a new line. For example:&#10;This is an amazing product!&#10;The service was just okay.&#10;I am extremely disappointed."
            value={inputText}
            onChange={(e) => {
              setInputText(e.target.value);
              clearResults();
            }}
          ></textarea>
        </div>


        {/* Action Buttons Section with new colors and effects */}
        <div className="flex flex-col sm:flex-row items-center justify-center space-y-4 sm:space-y-0 sm:space-x-4 mb-8">
          <button
            onClick={() => analyzeSentimentBatch(inputText.split('\n'))}
            // Changed button color to a vibrant teal with shadow and hover effects
            className="w-full sm:w-auto px-8 py-3 bg-emerald-500 text-white font-bold rounded-lg shadow-xl hover:bg-emerald-600 hover:scale-105 transition duration-300 transform-gpu focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 disabled:bg-gray-400 disabled:cursor-not-allowed"
            disabled={loading || !inputText.trim()}
          >
            Analyze Texts
          </button>
          <div className="relative w-full sm:w-auto">
            <input
              type="file"
              id="file-upload"
              accept=".txt,text/plain"
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              onChange={handleFileUpload}
            />
            <label
              htmlFor="file-upload"
              // Changed upload button color to a slightly lighter teal with shadow and hover effects
              className="w-full sm:w-auto px-8 py-3 bg-emerald-400 text-white font-bold rounded-lg shadow-md hover:bg-emerald-500 hover:scale-105 transition duration-300 transform-gpu flex items-center justify-center space-x-2 cursor-pointer"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zM6.293 6.707a1 1 0 010-1.414l3-3a1 1 0 011.414 0l3 3a1 1 0 01-1.414 1.414L11 5.414V13a1 1 0 11-2 0V5.414L6.707 6.707a1 1 0 01-1.414 0z" clipRule="evenodd" />
              </svg>
              <span>Upload Text File</span>
            </label>
          </div>
        </div>


        {/* Loading and Error Display */}
        {loading && (
          <div className="flex justify-center items-center mt-8">
            <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-emerald-500"></div>
            <p className="ml-4 text-lg text-gray-600">Analyzing sentiment...</p>
          </div>
        )}


        {error && (
          <div className="mt-8 p-4 bg-red-100 border border-red-400 text-red-700 rounded-lg">
            <p className="font-semibold">Error:</p>
            <p>{error}</p>
          </div>
        )}


        {/* Results Dashboard */}
        {analysisResults.length > 0 && (
          <div id="results-dashboard" className="mt-8 animate-fadeIn">
            <h2 className="text-3xl font-bold text-gray-800 mb-6 text-center">Analysis Results</h2>
            
            {/* Sentiment Distribution Chart */}
            <div className="bg-white rounded-xl shadow p-6 mb-8">
              <h3 className="text-xl font-semibold text-gray-800 mb-4">Sentiment Distribution</h3>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={getChartData()} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="count">
                    {getChartData().map((entry, index) => (
                      <Cell key={cell-${index}} fill={getBarColor(entry.name)} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>


            {/* Individual Text Analysis */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {analysisResults.map((result, index) => (
                <div key={index} className="bg-white rounded-xl shadow-md p-6 border-l-4 border-l-emerald-500 hover:scale-[1.02] transition-transform duration-300">
                  <div className="flex justify-between items-start mb-2">
                    <span className={text-md font-bold px-3 py-1 rounded-full ${getSentimentColor(result.classification)}}>
                      {result.classification}
                    </span>
                    <span className="text-sm font-semibold text-gray-500">
                      Confidence: {result.confidence_score ? ${(result.confidence_score * 100).toFixed(2)}% : 'N/A'}
                    </span>
                  </div>
                  <p className="text-gray-900 font-medium mb-3">"{result.originalText}"</p>
                  <p className="text-sm text-gray-700 mb-3">
                    <span className="font-semibold">Explanation:</span> {result.explanation}
                  </p>
                  {result.keywords && result.keywords.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      <span className="text-sm font-semibold text-gray-600">Keywords:</span>
                      {result.keywords.map((keyword, i) => (
                        <span key={i} className="bg-gray-200 text-gray-800 text-xs font-medium px-2.5 py-0.5 rounded-full">
                          {keyword}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>


            {/* Export Buttons */}
            <div className="flex flex-wrap justify-center gap-4 mt-8">
              <button
                onClick={exportToCSV}
                className="px-6 py-2 bg-emerald-500 text-white font-semibold rounded-lg shadow-md hover:bg-emerald-600 transition duration-200"
              >
                Export as CSV
              </button>
              <button
                onClick={exportToJSON}
                className="px-6 py-2 bg-emerald-500 text-white font-semibold rounded-lg shadow-md hover:bg-emerald-600 transition duration-200"
              >
                Export as JSON
              </button>
              <button
                onClick={exportToPDF}
                className="px-6 py-2 bg-emerald-500 text-white font-semibold rounded-lg shadow-md hover:bg-emerald-600 transition duration-200"
              >
                Export as PDF
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};