/**
 * Google Apps Script Backend for Image Upload Dashboard
 * 
 * Features:
 * - Image upload to Google Drive
 * - Image retrieval and management
 * - CORS friendly responses for React
 */

// ✅ ONLY THE FOLDER ID (not full URL)
const FOLDER_ID = "1bzBJx11o2wpW32S62AH0S-l0omgiIm3L";

// ✅ Helper function to create CORS-enabled responses
function createCORSResponse(data) {
  const output = ContentService.createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
  
  return output;
}

// Handle GET requests (for testing)
function doGet(e) {
  if (!e || !e.parameter) {
    return createCORSResponse({ success: false, message: 'No parameters provided' });
  }
  
  const action = e.parameter.action;
  
  if (action === 'list') {
    const folder = DriveApp.getFolderById(FOLDER_ID);
    const files = folder.getFiles();
    const photos = [];
    
    while (files.hasNext()) {
      const file = files.next();
      file.setSharing(DriveApp.Access.ANYONE, DriveApp.Permission.VIEW);
      
      photos.push({
        id: file.getId(),
        name: file.getName(),
        url: file.getUrl()
      });
    }
    
    return createCORSResponse({ success: true, photos: photos });
  }
  
  return createCORSResponse({ success: false, message: 'Invalid action' });
}


// Handle POST requests (main API endpoint)
function doPost(e) {
  try {
    const data = JSON.parse(e.postData.contents);
    const action = data.action;

    let result = {};

    if (action === "list") {
      result = listPhotos();
    } else if (action === "upload") {
      result = uploadPhoto(data);
    } else {
      result = {
        success: false,
        message: 'Invalid action. Use "list" or "upload"'
      };
    }

    return createCORSResponse(result);

  } catch (error) {
    Logger.log("Error in doPost: " + error.toString());
    return createCORSResponse({
      success: false,
      message: error.toString()
    });
  }
}

// Upload photo to Google Drive
function uploadPhoto(data) {
  try {
    if (!data.imageData || !data.fileName || !data.mimeType) {
      return {
        success: false,
        message: "Missing required fields: imageData, fileName, or mimeType"
      };
    }

    const folder = DriveApp.getFolderById(FOLDER_ID);

    // Extract base64 (remove data URL prefix)
    const base64Data = data.imageData.includes(",")
      ? data.imageData.split(",")[1]
      : data.imageData;

    const blob = Utilities.newBlob(
      Utilities.base64Decode(base64Data),
      data.mimeType,
      data.fileName
    );

    const file = folder.createFile(blob);

    // ✅ Make file truly public (not just shareable with link)
    file.setSharing(DriveApp.Access.ANYONE, DriveApp.Permission.VIEW);

    Logger.log("File uploaded successfully: " + file.getName());

    return {
      success: true,
      message: "Photo uploaded successfully",
      file: {
        id: file.getId(),
        name: file.getName(),
        url: file.getUrl(),
        // ✅ Use proper embed URL format
        viewUrl: `https://drive.google.com/uc?export=view&id=${file.getId()}`,
        downloadUrl: `https://drive.google.com/uc?export=download&id=${file.getId()}`,
        createdDate: file.getDateCreated().toISOString()
      }
    };

  } catch (error) {
    Logger.log("Error in uploadPhoto: " + error.toString());
    return {
      success: false,
      message: "Upload failed: " + error.toString()
    };
  }
}

// List all photos from Google Drive folder
function listPhotos() {
  try {
    const folder = DriveApp.getFolderById(FOLDER_ID);
    const files = folder.getFiles();
    const photoList = [];

    while (files.hasNext()) {
      const file = files.next();
      const mimeType = file.getMimeType();

      if (mimeType.startsWith("image/")) {
        photoList.push({
          id: file.getId(),
          name: file.getName(),
          url: file.getUrl(),
          // ✅ Use proper embed URL format instead of thumbnail
          viewUrl: `https://drive.google.com/uc?export=view&id=${file.getId()}`,
          downloadUrl: `https://drive.google.com/uc?export=download&id=${file.getId()}`,
          mimeType: mimeType,
          size: file.getSize(),
          createdDate: file.getDateCreated().toISOString(),
          modifiedDate: file.getLastUpdated().toISOString()
        });
      }
    }

    // Sort newest first
    photoList.sort((a, b) => new Date(b.createdDate) - new Date(a.createdDate));

    Logger.log("Listed " + photoList.length + " photos");

    return {
      success: true,
      count: photoList.length,
      photos: photoList
    };

  } catch (error) {
    Logger.log("Error in listPhotos: " + error.toString());
    return {
      success: false,
      message: "Failed to list photos: " + error.toString(),
      photos: []
    };
  }
}

// Optional: Delete a photo
function deletePhoto(fileId) {
  try {
    const file = DriveApp.getFileById(fileId);
    file.setTrashed(true);

    return {
      success: true,
      message: "Photo deleted successfully"
    };
  } catch (error) {
    return {
      success: false,
      message: "Delete failed: " + error.toString()
    };
  }
}

// Optional: Get folder info
function getFolderInfo() {
  try {
    const folder = DriveApp.getFolderById(FOLDER_ID);

    return {
      success: true,
      folder: {
        name: folder.getName(),
        id: folder.getId(),
        url: folder.getUrl()
      }
    };
  } catch (error) {
    return {
      success: false,
      message: "Failed to get folder info: " + error.toString()
    };
  }
}

function testDriveAccess() {
  const folder = DriveApp.getFolderById("1bzBJx11o2wpW32S62AH0S-l0omgiIm3L");
  Logger.log(folder.getName());
}
