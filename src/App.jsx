import { useState, useRef } from 'react'
import { jsPDF } from 'jspdf'
import './App.css'

function App() {
  const [images, setImages] = useState([])
  const [isGenerating, setIsGenerating] = useState(false)
  const [draggedIndex, setDraggedIndex] = useState(null)
  const [isDraggingFile, setIsDraggingFile] = useState(false)
  const fileInputRef = useRef(null)

  const processFiles = (files) => {
    const imageFiles = Array.from(files).filter(file => file.type.startsWith('image/'))

    imageFiles.forEach(file => {
      const reader = new FileReader()
      reader.onload = (event) => {
        setImages(prev => [...prev, {
          id: Date.now() + Math.random(),
          file: file,
          dataUrl: event.target.result,
          name: file.name
        }])
      }
      reader.readAsDataURL(file)
    })
  }

  const handleFileChange = (e) => {
    processFiles(e.target.files)
    e.target.value = ''
  }

  const handleDropZoneDragOver = (e) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDraggingFile(true)
  }

  const handleDropZoneDragLeave = (e) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDraggingFile(false)
  }

  const handleDropZoneDrop = (e) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDraggingFile(false)

    const files = e.dataTransfer.files
    if (files.length > 0) {
      processFiles(files)
    }
  }

  const removeImage = (id) => {
    setImages(prev => prev.filter(img => img.id !== id))
  }

  const handleDragStart = (e, index) => {
    setDraggedIndex(index)
    e.dataTransfer.effectAllowed = 'move'
  }

  const handleDragOver = (e, index) => {
    e.preventDefault()
    if (draggedIndex === null || draggedIndex === index) return

    const newImages = [...images]
    const draggedImage = newImages[draggedIndex]
    newImages.splice(draggedIndex, 1)
    newImages.splice(index, 0, draggedImage)
    setImages(newImages)
    setDraggedIndex(index)
  }

  const handleDragEnd = () => {
    setDraggedIndex(null)
  }

  const generatePDF = async () => {
    if (images.length === 0) return

    setIsGenerating(true)

    try {
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4'
      })

      const pageWidth = pdf.internal.pageSize.getWidth()
      const pageHeight = pdf.internal.pageSize.getHeight()
      const margin = 10

      for (let i = 0; i < images.length; i++) {
        if (i > 0) {
          pdf.addPage()
        }

        const img = new Image()
        img.src = images[i].dataUrl

        await new Promise((resolve) => {
          img.onload = () => {
            const imgWidth = img.width
            const imgHeight = img.height

            const maxWidth = pageWidth - (margin * 2)
            const maxHeight = pageHeight - (margin * 2)

            let width = maxWidth
            let height = (imgHeight / imgWidth) * width

            if (height > maxHeight) {
              height = maxHeight
              width = (imgWidth / imgHeight) * height
            }

            const x = (pageWidth - width) / 2
            const y = (pageHeight - height) / 2

            pdf.addImage(images[i].dataUrl, 'JPEG', x, y, width, height)
            resolve()
          }
        })
      }

      const timestamp = new Date().toISOString().slice(0, 10)
      pdf.save(`hoa-don-${timestamp}.pdf`)
    } catch (error) {
      console.error('Error generating PDF:', error)
      alert('Có lỗi khi tạo PDF. Vui lòng thử lại.')
    } finally {
      setIsGenerating(false)
    }
  }

  const clearAll = () => {
    setImages([])
  }

  return (
    <div className="app">
      <header className="header">
        <h1>Images to PDF</h1>
        <p className="subtitle">Upload ảnh hóa đơn và merge thành file PDF</p>
      </header>

      <div
        className={`drop-zone ${isDraggingFile ? 'drag-over' : ''}`}
        onDragOver={handleDropZoneDragOver}
        onDragLeave={handleDropZoneDragLeave}
        onDrop={handleDropZoneDrop}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          multiple
          onChange={handleFileChange}
          className="file-input"
          id="file-input"
        />
        <div className="drop-zone-content">
          <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="drop-icon">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
            <polyline points="17 8 12 3 7 8"/>
            <line x1="12" y1="3" x2="12" y2="15"/>
          </svg>
          <p className="drop-text">Kéo thả ảnh vào đây</p>
          <p className="drop-or">hoặc</p>
          <label htmlFor="file-input" className="upload-btn">
            Chọn ảnh từ máy tính
          </label>
        </div>
        {images.length > 0 && (
          <span className="file-count">{images.length} ảnh đã chọn</span>
        )}
      </div>

      {images.length > 0 && (
        <>
          <p className="drag-hint">Kéo thả để sắp xếp thứ tự ảnh</p>

          <div className="images-grid">
            {images.map((image, index) => (
              <div
                key={image.id}
                className={`image-card ${draggedIndex === index ? 'dragging' : ''}`}
                draggable
                onDragStart={(e) => handleDragStart(e, index)}
                onDragOver={(e) => handleDragOver(e, index)}
                onDragEnd={handleDragEnd}
              >
                <span className="image-order">{index + 1}</span>
                <img src={image.dataUrl} alt={image.name} className="image-preview" />
                <button
                  className="remove-btn"
                  onClick={() => removeImage(image.id)}
                  title="Xóa ảnh"
                >
                  &times;
                </button>
                <p className="image-name">{image.name}</p>
              </div>
            ))}
          </div>

          <div className="actions">
            <button className="btn btn-secondary" onClick={clearAll}>
              Xóa tất cả
            </button>
            <button
              className="btn btn-primary"
              onClick={generatePDF}
              disabled={isGenerating}
            >
              {isGenerating ? 'Đang tạo PDF...' : 'Tạo PDF'}
            </button>
          </div>
        </>
      )}
    </div>
  )
}

export default App
