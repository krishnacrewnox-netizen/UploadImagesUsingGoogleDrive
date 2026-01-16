import React, { useState, useEffect } from "react";
import { Upload, Loader2, AlertCircle, Camera } from "lucide-react";

// Replace with your deployed Google Apps Script URL
const APPS_SCRIPT_URL =
  "https://script.google.com/macros/s/AKfycby_bnhRZq30N_yC2RPwnGfIk73VxJCH7jRvsESF4yIPZ1p6zw9rjv22RULQG6xHHM8w/exec";

export default function PhotoUploadApp() {
  const [urls, setUrls] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    loadPhotos();
  }, []);

  const loadPhotos = async () => {
    try {
      setLoading(true);
      setError("");

      console.log("📸 Fetching photos from:", APPS_SCRIPT_URL);

      // Use POST request to match backend doPost handler
      const response = await fetch(APPS_SCRIPT_URL, {
        method: "POST",
        headers: {
          "Content-Type": "text/plain;charset=utf-8", // ✅ IMPORTANT: Avoids CORS preflight
        },
        body: JSON.stringify({
          action: "list",
        }),
      });

      const data = await response.json();
      console.log("📊 Response data:", data);

      if (data.success) {
        const photoUrls = (data.photos || []).map(photo => 
          `https://drive.google.com/thumbnail?id=${photo.id}&sz=w1000`
        );
        setUrls(photoUrls);
      } else {
        console.error("❌ API Error:", data.message);
        setError(data.message || "Failed to load photos");
      }
    } catch (err) {
      console.error("❌ Fetch Error:", err);
      setError("Error loading photos: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleFileSelect = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setError("Please select an image file");
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setError("File size must be less than 10MB");
      return;
    }

    setUploading(true);
    setError("");
    setSuccess("");

    try {
      const reader = new FileReader();

      reader.onload = async (event) => {
        try {
          const response = await fetch(APPS_SCRIPT_URL, {
            method: "POST",
            headers: {
              "Content-Type": "text/plain;charset=utf-8", // ✅ IMPORTANT: Avoids CORS preflight
            },
            body: JSON.stringify({
              action: "upload",
              imageData: event.target.result,
              fileName: file.name,
              mimeType: file.type,
            }),
          });

          const data = await response.json();

          if (data.success) {
            setSuccess("Photo uploaded successfully!");
            const newUrl = `https://drive.google.com/thumbnail?id=${data.file.id}&sz=w1000`;
            setUrls([newUrl, ...urls]);
            e.target.value = "";
            setTimeout(() => setSuccess(""), 3000);
          } else {
            setError(data.message || "Upload failed");
          }
        } catch (err) {
          setError("Upload error: " + err.message);
        } finally {
          setUploading(false);
        }
      };

      reader.onerror = () => {
        setError("Failed to read file");
        setUploading(false);
      };

      reader.readAsDataURL(file);
    } catch (err) {
      setError("Error: " + err.message);
      setUploading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-8">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-800 mb-2">
            Photo Gallery
          </h1>
          <p className="text-gray-600">
            Upload and view your photos stored in Google Drive
          </p>
        </div>

        {/* Upload Section */}
        <div className="bg-white rounded-lg shadow-lg p-6 mb-8">
          <div className="flex flex-col items-center">
            <label
              htmlFor="file-upload"
              className={`flex items-center gap-2 px-6 py-3 rounded-lg font-semibold cursor-pointer transition-all ${
                uploading
                  ? "bg-gray-300 cursor-not-allowed"
                  : "bg-indigo-600 hover:bg-indigo-700 text-white"
              }`}
            >
              {uploading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Uploading...
                </>
              ) : (
                <>
                  <Upload className="w-5 h-5" />
                  Choose Photo
                </>
              )}
            </label>
            <input
              id="file-upload"
              type="file"
              accept="image/*"
              onChange={handleFileSelect}
              disabled={uploading}
              className="hidden"
            />
            <p className="text-sm text-gray-500 mt-2">Max file size: 10MB</p>
          </div>

          {/* Messages */}
          {error && (
            <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg flex items-center gap-2 text-red-700">
              <AlertCircle className="w-5 h-5" />
              {error}
            </div>
          )}

          {success && (
            <div className="mt-4 p-3 bg-green-50 border border-green-200 rounded-lg text-green-700">
              {success}
            </div>
          )}
        </div>

        {/* Photos Grid */}
        {loading ? (
          <div className="flex justify-center items-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
          </div>
        ) : urls.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-lg shadow">
            <Camera className="w-16 h-16 mx-auto text-gray-300 mb-4" />
            <p className="text-gray-500 text-lg">
              No photos yet. Upload your first photo!
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {urls.map((url, index) => (
              <div key={index} className="bg-white rounded-lg shadow-md overflow-hidden">
                <img src={url} alt="img" className="w-full h-full object-cover" />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
