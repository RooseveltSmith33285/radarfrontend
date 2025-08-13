import React, { useState } from 'react';
import { Upload, Download, MapPin, FileText, AlertCircle, CheckCircle } from 'lucide-react';

function App() {
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState(null);
  const [error, setError] = useState(null);

  // Handle file selection
  const handleFileSelect = (event) => {
    const selectedFile = event.target.files[0];
    if (selectedFile && selectedFile.type === 'text/csv') {
      setFile(selectedFile);
      setError(null);
      setResults(null);
    } else {
      setError('Please select a valid CSV file');
      setFile(null);
    }
  };

  // Convert CSV string to downloadable blob
  const downloadCSV = (csvContent, filename) => {
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Generate CSV content from results
  const generateCSV = (data) => {
    const headers = ['Address_Type', 'Address', 'Latitude', 'Longitude', 'Display_Name', 'Geocoded_Successfully'];
    const csvRows = [headers.join(',')];

    // Add successful geocoded addresses
    data.geofences.forEach(item => {
      // Map source column to address type
      let addressType = 'Unknown';
      if (item.source_column === 'Primary Address') {
        addressType = 'Primary Address';
      } else if (item.source_column === 'Other Site Visiting Address') {
        addressType = 'Secondary Address';
      } else if (item.source_column && item.source_column.toLowerCase().includes('primary')) {
        addressType = 'Primary Address';
      } else if (item.source_column && (item.source_column.toLowerCase().includes('other') || item.source_column.toLowerCase().includes('visiting'))) {
        addressType = 'Secondary Address';
      }

      const row = [
        `"${addressType}"`,
        `"${item.address}"`,
        item.coordinates.latitude,
        item.coordinates.longitude,
        `"${item.display_name || item.formatted_address || ''}"`,
        'Yes'
      ];
      csvRows.push(row.join(','));
    });

    // Add failed addresses
    data.failed_addresses.forEach(addressInfo => {
      // Map source column to address type
      let addressType = 'Unknown';
      if (addressInfo.source_column === 'Primary Address') {
        addressType = 'Primary Address';
      } else if (addressInfo.source_column === 'Other Site Visiting Address') {
        addressType = 'Secondary Address';
      } else if (addressInfo.source_column && addressInfo.source_column.toLowerCase().includes('primary')) {
        addressType = 'Primary Address';
      } else if (addressInfo.source_column && (addressInfo.source_column.toLowerCase().includes('other') || addressInfo.source_column.toLowerCase().includes('visiting'))) {
        addressType = 'Secondary Address';
      }

      const row = [
        `"${addressType}"`,
        `"${addressInfo.address || addressInfo}"`,
        '',
        '',
        '',
        'No'
      ];
      csvRows.push(row.join(','));
    });

    return csvRows.join('\n');
  };

  // Upload and process file
  const handleUpload = async () => {
    if (!file) {
      setError('Please select a file first');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      // Create FormData to send file
      const formData = new FormData();
      formData.append('csvFile', file);

      // Upload file and process addresses
      const response = await fetch('https://radarbackend.vercel.app/create-geofence', {
        method: 'POST',
        body: formData // Send FormData directly, don't set Content-Type header
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || `Server error: ${response.status}`);
      }

      const data = await response.json();
      setResults(data);

      // Auto-download the results CSV
      const csvContent = generateCSV(data);
      const timestamp = new Date().toISOString().slice(0, 19).replace(/:/g, '-');
      downloadCSV(csvContent, `geocoded_addresses_${timestamp}.csv`);

    } catch (err) {
      setError(`Error processing file: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  // Manual download of results
  const handleDownload = () => {
    if (results) {
      const csvContent = generateCSV(results);
      const timestamp = new Date().toISOString().slice(0, 19).replace(/:/g, '-');
      downloadCSV(csvContent, `geocoded_addresses_${timestamp}.csv`);
    }
  };

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(to bottom right, #dbeafe, #e0e7ff)',
      padding: '2rem'
    }}>
      <div style={{ 
        maxWidth: '56rem', 
        margin: '0 auto' 
      }}>
        {/* Header */}
        <div style={{ 
          textAlign: 'center', 
          marginBottom: '2rem' 
        }}>
          <div style={{ 
            display: 'flex', 
            alignItems: 'center', 
            justifyContent: 'center', 
            marginBottom: '1rem' 
          }}>
            <MapPin style={{ 
              width: '2rem', 
              height: '2rem', 
              color: '#4f46e5', 
              marginRight: '0.5rem' 
            }} />
            <h1 style={{ 
              fontSize: '1.875rem', 
              fontWeight: 'bold', 
              color: '#1f2937' 
            }}>CSV Geofence Generator</h1>
          </div>
          <p style={{ 
            color: '#4b5563' 
          }}>
            Upload a CSV file with addresses and get coordinates for geofencing
          </p>
        </div>

        {/* Upload Section */}
        <div style={{
          backgroundColor: 'white',
          borderRadius: '0.5rem',
          boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)',
          padding: '1.5rem',
          marginBottom: '1.5rem'
        }}>
          <h2 style={{
            fontSize: '1.25rem',
            fontWeight: '600',
            color: '#1f2937',
            marginBottom: '1rem',
            display: 'flex',
            alignItems: 'center'
          }}>
            <Upload style={{ 
              width: '1.25rem', 
              height: '1.25rem', 
              marginRight: '0.5rem' 
            }} />
            Upload CSV File
          </h2>
          
          <div style={{
            border: '2px dashed #d1d5db',
            borderRadius: '0.5rem',
            padding: '1.5rem',
            textAlign: 'center',
            transition: 'border-color 0.15s ease-in-out',
            cursor: 'pointer'
          }}
          onMouseEnter={(e) => e.target.style.borderColor = '#818cf8'}
          onMouseLeave={(e) => e.target.style.borderColor = '#d1d5db'}>
            <input
              type="file"
              accept=".csv"
              onChange={handleFileSelect}
              style={{ display: 'none' }}
              id="csvFileInput"
            />
            <label htmlFor="csvFileInput" style={{ cursor: 'pointer' }}>
              <FileText style={{ 
                width: '3rem', 
                height: '3rem', 
                color: '#9ca3af', 
                margin: '0 auto 1rem auto',
                display: 'block'
              }} />
              <p style={{ 
                color: '#4b5563', 
                marginBottom: '0.5rem' 
              }}>
                Click to select a CSV file or drag and drop
              </p>
              <p style={{ 
                fontSize: '0.875rem', 
                color: '#6b7280' 
              }}>
                Supports files with "Primary Address" and "Other Site Visiting Address" columns
              </p>
            </label>
          </div>

          {file && (
            <div style={{
              marginTop: '1rem',
              padding: '0.75rem',
              backgroundColor: '#f0fdf4',
              border: '1px solid #bbf7d0',
              borderRadius: '0.375rem'
            }}>
              <p style={{ 
                color: '#166534', 
                display: 'flex', 
                alignItems: 'center' 
              }}>
                <CheckCircle style={{ 
                  width: '1rem', 
                  height: '1rem', 
                  marginRight: '0.5rem' 
                }} />
                Selected: {file.name} ({(file.size / 1024).toFixed(2)} KB)
              </p>
            </div>
          )}

          {error && (
            <div style={{
              marginTop: '1rem',
              padding: '0.75rem',
              backgroundColor: '#fef2f2',
              border: '1px solid #fecaca',
              borderRadius: '0.375rem'
            }}>
              <p style={{ 
                color: '#991b1b', 
                display: 'flex', 
                alignItems: 'center' 
              }}>
                <AlertCircle style={{ 
                  width: '1rem', 
                  height: '1rem', 
                  marginRight: '0.5rem' 
                }} />
                {error}
              </p>
            </div>
          )}

          <button
            onClick={handleUpload}
            disabled={!file || loading}
            style={{
              marginTop: '1rem',
              width: '100%',
              paddingTop: '0.75rem',
              paddingBottom: '0.75rem',
              paddingLeft: '1rem',
              paddingRight: '1rem',
              borderRadius: '0.375rem',
              fontWeight: '500',
              transition: 'background-color 0.15s ease-in-out',
              backgroundColor: (!file || loading) ? '#d1d5db' : '#4f46e5',
              color: (!file || loading) ? '#6b7280' : 'white',
              cursor: (!file || loading) ? 'not-allowed' : 'pointer',
              border: 'none'
            }}
            onMouseEnter={(e) => {
              if (!(!file || loading)) {
                e.target.style.backgroundColor = '#4338ca';
              }
            }}
            onMouseLeave={(e) => {
              if (!(!file || loading)) {
                e.target.style.backgroundColor = '#4f46e5';
              }
            }}
          >
            {loading ? (
              <div style={{ 
                display: 'flex', 
                alignItems: 'center', 
                justifyContent: 'center' 
              }}>
                <div style={{
                  width: '1.25rem',
                  height: '1.25rem',
                  border: '2px solid transparent',
                  borderTop: '2px solid white',
                  borderRadius: '50%',
                  animation: 'spin 1s linear infinite',
                  marginRight: '0.5rem'
                }}></div>
                Processing Addresses...
              </div>
            ) : (
              'Upload and Process'
            )}
          </button>
        </div>

        {/* Results Section */}
        {results && (
          <div style={{
            backgroundColor: 'white',
            borderRadius: '0.5rem',
            boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)',
            padding: '1.5rem'
          }}>
            <h2 style={{
              fontSize: '1.25rem',
              fontWeight: '600',
              color: '#1f2937',
              marginBottom: '1rem',
              display: 'flex',
              alignItems: 'center'
            }}>
              <MapPin style={{ 
                width: '1.25rem', 
                height: '1.25rem', 
                marginRight: '0.5rem' 
              }} />
              Processing Results
            </h2>

            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
              gap: '1rem',
              marginBottom: '1.5rem'
            }}>
              <div style={{
                backgroundColor: '#dbeafe',
                padding: '1rem',
                borderRadius: '0.5rem',
                textAlign: 'center'
              }}>
                <div style={{
                  fontSize: '2rem',
                  fontWeight: 'bold',
                  color: '#2563eb'
                }}>{results.total_addresses}</div>
                <div style={{
                  fontSize: '0.875rem',
                  color: '#1e40af'
                }}>Total Addresses</div>
              </div>
              <div style={{
                backgroundColor: '#dcfce7',
                padding: '1rem',
                borderRadius: '0.5rem',
                textAlign: 'center'
              }}>
                <div style={{
                  fontSize: '2rem',
                  fontWeight: 'bold',
                  color: '#16a34a'
                }}>{results.successfully_geocoded}</div>
                <div style={{
                  fontSize: '0.875rem',
                  color: '#15803d'
                }}>Successfully Geocoded</div>
              </div>
              <div style={{
                backgroundColor: '#fee2e2',
                padding: '1rem',
                borderRadius: '0.5rem',
                textAlign: 'center'
              }}>
                <div style={{
                  fontSize: '2rem',
                  fontWeight: 'bold',
                  color: '#dc2626'
                }}>{results.failed_geocoding}</div>
                <div style={{
                  fontSize: '0.875rem',
                  color: '#b91c1c'
                }}>Failed to Geocode</div>
              </div>
            </div>

            <button
              onClick={handleDownload}
              style={{
                width: '100%',
                backgroundColor: '#16a34a',
                color: 'white',
                paddingTop: '0.75rem',
                paddingBottom: '0.75rem',
                paddingLeft: '1rem',
                paddingRight: '1rem',
                borderRadius: '0.375rem',
                fontWeight: '500',
                transition: 'background-color 0.15s ease-in-out',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                border: 'none',
                cursor: 'pointer'
              }}
              onMouseEnter={(e) => e.target.style.backgroundColor = '#15803d'}
              onMouseLeave={(e) => e.target.style.backgroundColor = '#16a34a'}
            >
              <Download style={{ 
                width: '1.25rem', 
                height: '1.25rem', 
                marginRight: '0.5rem' 
              }} />
              Download Results CSV
            </button>

            {/* Success Preview */}
            {results.geofences.length > 0 && (
              <div style={{ marginTop: '1.5rem' }}>
                <h3 style={{
                  fontSize: '1.125rem',
                  fontWeight: '500',
                  color: '#1f2937',
                  marginBottom: '0.75rem'
                }}>Sample Geocoded Addresses:</h3>
                <div style={{
                  backgroundColor: '#f9fafb',
                  borderRadius: '0.375rem',
                  padding: '1rem',
                  maxHeight: '15rem',
                  overflowY: 'auto'
                }}>
                  {results.geofences.slice(0, 5).map((item, index) => (
                    <div key={index} style={{ 
                      marginBottom: '0.5rem', 
                      fontSize: '0.875rem' 
                    }}>
                      <div style={{
                        fontWeight: '500',
                        color: '#1f2937'
                      }}>{item.address}</div>
                      <div style={{
                        color: '#4b5563'
                      }}>
                        Lat: {item.coordinates.latitude}, Lng: {item.coordinates.longitude}
                      </div>
                    </div>
                  ))}
                  {results.geofences.length > 5 && (
                    <div style={{
                      color: '#6b7280',
                      fontSize: '0.875rem',
                      marginTop: '0.5rem'
                    }}>
                      ... and {results.geofences.length - 5} more addresses
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Failed Addresses */}
            {results.failed_addresses.length > 0 && (
              <div style={{ marginTop: '1.5rem' }}>
                <h3 style={{
                  fontSize: '1.125rem',
                  fontWeight: '500',
                  color: '#1f2937',
                  marginBottom: '0.75rem'
                }}>Failed to Geocode:</h3>
                <div style={{
                  backgroundColor: '#fef2f2',
                  borderRadius: '0.375rem',
                  padding: '1rem',
                  maxHeight: '10rem',
                  overflowY: 'auto'
                }}>
                  {results.failed_addresses.map((addressInfo, index) => {
                    // Map source column to display type
                    let addressType = 'Unknown';
                    if (addressInfo.source_column === 'Primary Address') {
                      addressType = 'Primary';
                    } else if (addressInfo.source_column === 'Other Site Visiting Address') {
                      addressType = 'Secondary';
                    } else if (addressInfo.source_column && addressInfo.source_column.toLowerCase().includes('primary')) {
                      addressType = 'Primary';
                    } else if (addressInfo.source_column && (addressInfo.source_column.toLowerCase().includes('other') || addressInfo.source_column.toLowerCase().includes('visiting'))) {
                      addressType = 'Secondary';
                    }
                    
                    return (
                      <div key={index} style={{
                        fontSize: '0.875rem',
                        color: '#991b1b',
                        marginBottom: '0.25rem'
                      }}>
                        <span style={{ fontWeight: '500' }}>[{addressType}]</span> {addressInfo.address || addressInfo}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Instructions */}
        <div style={{
          marginTop: '2rem',
          backgroundColor: 'white',
          borderRadius: '0.5rem',
          boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)',
          padding: '1.5rem'
        }}>
          <h3 style={{
            fontSize: '1.125rem',
            fontWeight: '600',
            color: '#1f2937',
            marginBottom: '0.75rem'
          }}>How to use:</h3>
          <ol style={{
            listStyleType: 'decimal',
            listStylePosition: 'inside',
            color: '#4b5563',
            lineHeight: '1.5'
          }}>
            <li style={{ marginBottom: '0.5rem' }}>Upload a CSV file containing addresses in columns named "Primary Address" or "Other Site Visiting Address"</li>
            <li style={{ marginBottom: '0.5rem' }}>Click "Upload and Process" to geocode all addresses</li>
            <li style={{ marginBottom: '0.5rem' }}>The results CSV will automatically download with latitude and longitude coordinates</li>
            <li>Use the coordinates for geofencing in your applications</li>
          </ol>
        </div>
      </div>
      
      {/* CSS Animation for spinner */}
      <style jsx>{`
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}

export default App;