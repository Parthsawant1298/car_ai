import clientPromise from '@/app/lib/mongodb'
import { ObjectId } from 'mongodb'

export async function POST(request) {
  try {
    const client = await clientPromise
    const db = client.db('ai-copilot')
    
    const data = await request.json()
    const session = {
      startTime: new Date(),
      userAgent: request.headers.get('user-agent'),
      ...data
    }
    
    const result = await db.collection('sessions').insertOne(session)
    
    return Response.json({ 
      success: true, 
      sessionId: result.insertedId 
    }, { 
      status: 201,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'POST, PATCH, GET, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type',
      }
    })
  } catch (error) {
    console.error('Session creation error:', error)
    return Response.json({ 
      success: false, 
      error: 'Failed to create session' 
    }, { status: 500 })
  }
}

export async function PATCH(request) {
  try {
    const client = await clientPromise
    const db = client.db('ai-copilot')
    
    const { sessionId, ...updateData } = await request.json()
    
    if (!sessionId) {
      return Response.json({ 
        success: false, 
        error: 'Session ID is required' 
      }, { status: 400 })
    }
    
    let mongoId
    
    try {
      mongoId = new ObjectId(sessionId)
    } catch (idError) {
      return Response.json({ 
        success: false, 
        error: 'Invalid session ID format' 
      }, { status: 400 })
    }
    
    const result = await db.collection('sessions').updateOne(
      { _id: mongoId },
      { 
        $set: { 
          ...updateData,
          lastUpdated: new Date()
        } 
      }
    )
    
    return Response.json({ 
      success: true, 
      modifiedCount: result.modifiedCount 
    }, {
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'POST, PATCH, GET, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type',
      }
    })
  } catch (error) {
    console.error('Session update error:', error)
    return Response.json({ 
      success: false, 
      error: 'Failed to update session' 
    }, { status: 500 })
  }
}

export async function GET(request) {
  try {
    const client = await clientPromise
    const db = client.db('ai-copilot')
    
    const url = new URL(request.url)
    const limit = parseInt(url.searchParams.get('limit')) || 10
    const page = parseInt(url.searchParams.get('page')) || 1
    const skip = (page - 1) * limit
    
    const sessions = await db.collection('sessions')
      .find({})
      .sort({ startTime: -1 })
      .skip(skip)
      .limit(limit)
      .toArray()
    
    const total = await db.collection('sessions').countDocuments()
    
    return Response.json({
      success: true,
      sessions,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    }, {
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'POST, PATCH, GET, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type',
      }
    })
  } catch (error) {
    console.error('Sessions fetch error:', error)
    return Response.json({ 
      success: false, 
      error: 'Failed to fetch sessions' 
    }, { status: 500 })
  }
}

export async function OPTIONS(request) {
  return new Response(null, {
    status: 200,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, PATCH, GET, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    },
  })
}
