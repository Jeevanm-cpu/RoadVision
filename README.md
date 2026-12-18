# 🛣️ RoadVision
### AI-Based Road Damage Detection and Mapping System

RoadVision is an AI-powered road inspection application that uses deep learning and computer vision to detect road damage, identify potholes, and visualize detected damage locations on an interactive map.

The system combines a YOLO-based detection model with a FastAPI backend and a React dashboard to provide image, video, and live-camera road damage detection.

---

## 📌 Overview

Road damage such as cracks and potholes can affect road safety and vehicle movement. Traditional road inspection often requires manual observation, which can be time-consuming.

RoadVision aims to simplify this process using deep learning.

The application detects four categories of road damage:

- **D00** – Longitudinal Crack
- **D10** – Transverse Crack
- **D20** – Alligator Crack
- **D40** – Pothole

The detected objects are displayed with bounding boxes, confidence scores, and severity classifications.

The application also supports geographical tagging and interactive visualization of detection records.

## ✨ Features

| Module | Description |
|---|---|
| 🖼️ Image Detection | Upload road images and identify damage using the trained YOLO model. |
| 🎞️ Video Detection | Analyze road videos and generate annotated detection results. |
| 📷 Live Camera | Capture camera frames and perform road damage detection. |
| 📍 GPS Location | Attach geographical coordinates to detections where location information is available. |
| 🗺️ Interactive Map | Visualize geolocated road damage using OpenStreetMap and Leaflet. |
| 📊 Analytics | View detection statistics, class distribution, and severity information. |
| 🗂️ Detection History | Browse, filter, manage, and export previously stored detections. |
| 🧠 Model Information | View model details, supported classes, and evaluation metrics. |
| 🔬 Training & Experiments | Explore available training experiments and model performance comparisons. |
| ⚙️ Settings | Configure detection confidence and application preferences. |
| 💾 Storage Management | Monitor dataset, storage, and application file usage. |

## 🧠 Deep Learning Model

RoadVision uses an Ultralytics YOLO26-based object detection model trained for road damage identification.

The application uses the trained checkpoint:

`yolo26s_full_best.pt`

The model identifies road damage by predicting:

- Damage class
- Bounding box coordinates
- Confidence score
- Severity level

### Model evaluation

| Metric | Value |
|---|---:|
| Precision | 66.73% |
| Recall | 55.55% |
| F1 Score | 60.62% |
| mAP@50 | 61.39% |
| mAP@50–95 | 32.72% |

*These values represent the recorded evaluation results for the current model checkpoint. Actual detection performance may vary depending on image quality and road conditions.*

## 🏗️ System Architecture

RoadVision follows a frontend-backend architecture.

```mermaid
flowchart TD
    A[User] --> B[React Dashboard]
    B --> C[FastAPI Backend]
    C --> D[YOLO26 Detection Model]
    D --> E[Road Damage Predictions]
    C --> F[(SQLite Database)]
    E --> F
    F --> G[Detection History and Analytics]
    E --> H[GPS Coordinates]
    H --> I[OpenStreetMap]
    G --> B
    I --> B
```

### Application workflow

1. The user uploads an image, video, or starts the live camera.
2. The frontend sends the input to the FastAPI backend.
3. The backend processes the input using the trained YOLO model.
4. The model identifies road damage and generates predictions.
5. Detection results are returned to the frontend.
6. Available geographical coordinates are associated with the detections.
7. Detection records are stored in the database.
8. The dashboard displays results, analytics, history, and map locations.

## 🧰 Technology Stack

| Layer | Technologies |
|---|---|
| Programming Language | Python, TypeScript, JavaScript |
| Deep Learning | PyTorch, Ultralytics YOLO26 |
| Computer Vision | OpenCV |
| Backend | FastAPI, Uvicorn |
| Frontend | React 19, Vite, Tailwind CSS 4 |
| UI Components | Lucide React, Motion |
| Data Visualization | Recharts |
| Mapping | Leaflet, React-Leaflet, OpenStreetMap |
| Database | SQLite |
| Development Tools | Visual Studio Code, PowerShell |

## 📁 Project Structure

```text
RoadVision/
│
├── backend/
│   └── app/
│       ├── api/
│       ├── core/
│       ├── db/
│       ├── services/
│       └── main.py
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── lib/
│   │   ├── App.tsx
│   │   └── index.css
│   └── package.json
│
├── models/
│   └── weights/
│       └── yolo26s_full_best.pt
│
├── demo_images/
├── dataset/
├── training/
├── experiments/
├── scripts/
├── tests/
├── .env
└── README.md
```

*Generated datasets, model outputs, and other runtime files may vary depending on the local setup.*

## 🚀 Installation and Setup

### Prerequisites

- Python 3.11 or later
- Node.js 20.19 or later
- npm
- Visual Studio Code (recommended)

### 1. Clone the repository

```bash
git clone https://github.com/Jeevanm-cpu/RoadVision.git
cd RoadVision
```

Replace the repository URL with your actual GitHub repository URL.

### 2. Set up the Python environment

```powershell
python -m venv .venv
.venv\Scripts\Activate.ps1
```

Install the backend dependencies:

```powershell
pip install -r requirements.txt
```

### 3. Configure the model

Create a `.env` file in the project root:

```env
RDD_MODEL_WEIGHTS=yolo26s_full_best.pt
RDD_MODEL_DEVICE=cpu
RDD_MODEL_IMGSZ=640
RDD_DEFAULT_CONFIDENCE=0.50
RDD_ENVIRONMENT=development
RDD_LAZY_MODEL=false
```

Ensure the trained model checkpoint is available in the configured model weights directory.

### 4. Start the backend

Run from the project root:

```powershell
.venv\Scripts\python.exe -m uvicorn backend.app.main:app --host 127.0.0.1 --port 8000
```

Backend API:

`http://127.0.0.1:8000`

Interactive API documentation:

`http://127.0.0.1:8000/docs`

### 5. Start the frontend

Open another terminal:

```powershell
cd frontend
npm install
npm run dev
```

Open the frontend in your browser:

`http://localhost:5173`

Keep both frontend and backend running while using the locally hosted application.

## 📡 API Overview

The FastAPI backend provides endpoints for application operations.

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/inference/image` | Image-based road damage detection |
| POST | `/api/inference/video` | Video-based road damage detection |
| POST | `/api/inference/frame` | Live camera frame detection |
| GET | `/api/detections` | Retrieve detection history |
| GET | `/api/map/detections` | Retrieve geographical detection data |
| GET | `/api/stats` | Retrieve analytics statistics |
| GET | `/api/model` | Retrieve model information |

Full API documentation is available through the local FastAPI Swagger interface.

## 🗺️ Mapping and Geolocation

RoadVision integrates Leaflet with OpenStreetMap to display detected road damage geographically.

The mapping module supports:

- Displaying detections with geographical coordinates.
- Grouping nearby markers.
- Heatmap visualization.
- Filtering by damage class and severity.
- Viewing detection details through map popups.
- Navigating from detection records to their map locations.

Location information is only attached when available through the supported location methods.

## ⚠️ Limitations

- Detection accuracy depends on the trained model and input image quality.
- Small, unclear, or partially hidden road damage may be missed.
- CPU inference can be slower than GPU inference.
- GPS information may be unavailable or inaccurate in some environments.
- Severity classification is an estimate for inspection prioritization, not an engineering-certified road condition assessment.
- Public deployment requires a separately hosted backend, model files, and persistent database storage. A static frontend deployment alone does not provide Python-based model inference.

## 🔮 Future Enhancements

- Deploy the complete application online.
- Improve detection accuracy using additional road damage datasets.
- Optimize model inference for faster processing.
- Integrate more geographical and road-condition information.
- Develop a mobile-friendly road inspection experience.
- Enable centralized road damage reporting and monitoring.

## 🎯 Project Objective

The primary objective of RoadVision is to develop an intelligent road inspection system that combines deep learning, computer vision, geographical information, and web technologies to support faster road damage identification and monitoring.

By automating detection and providing geographical visualization, RoadVision aims to make road inspection more efficient and accessible.

---

**RoadVision — Detect. Locate. Monitor.**
