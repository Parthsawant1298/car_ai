import { readFile } from 'fs/promises'
import { NextResponse } from 'next/server'
import { join } from 'path'

export async function GET(request, { params }) {
  try {
    const resolvedParams = await params
    const { path } = resolvedParams
    const fileName = path.join('/')
    
    // Construct the file path
    const filePath = join(process.cwd(), 'public', 'models', fileName)
    
    console.log(`Attempting to serve model file: ${fileName}`)
    console.log(`File path: ${filePath}`)
    
    // Check if file exists first
    try {
      await readFile(filePath)
    } catch (fileError) {
      console.error(`Model file not found: ${fileName}`)
      // Return 404 instead of JSON for missing model files
      return new NextResponse('Model file not found', {
        status: 404,
        headers: {
          'Content-Type': 'text/plain',
        }
      })
    }
    
    // Read the file
    const fileBuffer = await readFile(filePath)
    
    // Determine content type based on file extension
    let contentType = 'application/octet-stream'
    if (fileName.endsWith('.json')) {
      contentType = 'application/json'
    }
    
    // Return the file with proper headers
    return new NextResponse(fileBuffer, {
      status: 200,
      headers: {
        'Content-Type': contentType,
        'Cache-Control': 'public, max-age=31536000',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET',
        'Access-Control-Allow-Headers': 'Content-Type',
      },
    })
  } catch (error) {
    console.error('Error serving model file:', error)
    return new NextResponse('Server error', {
      status: 500,
      headers: {
        'Content-Type': 'text/plain',
      }
    })
  }
}
