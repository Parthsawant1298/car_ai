import clientPromise from '@/app/lib/mongodb'

export async function POST(request) {
  try {
    const client = await clientPromise
    const db = client.db('ai-copilot')
    
    const data = await request.json()
    
    // Validate required fields
    if (!data.eventType) {
      return Response.json({ 
        success: false, 
        error: 'Event type is required' 
      }, { status: 400 })
    }
    const analyticsEvent = {
      timestamp: new Date(),
      ...data
    }
    
    await db.collection('analytics').insertOne(analyticsEvent)
    
    return Response.json({ success: true }, { 
      status: 201,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type',
      }
    })
  } catch (error) {
    console.error('Analytics error:', error)
    return Response.json({ 
      success: false, 
      error: 'Failed to log analytics' 
    }, { status: 500 })
  }
}

export async function GET(request) {
  try {
    const client = await clientPromise
    const db = client.db('ai-copilot')
    
    const url = new URL(request.url)
    const timeframe = url.searchParams.get('timeframe') || '24h'
    
    let startDate = new Date()
    switch (timeframe) {
      case '1h':
        startDate.setHours(startDate.getHours() - 1)
        break
      case '24h':
        startDate.setDate(startDate.getDate() - 1)
        break
      case '7d':
        startDate.setDate(startDate.getDate() - 7)
        break
      case '30d':
        startDate.setDate(startDate.getDate() - 30)
        break
      default:
        startDate.setDate(startDate.getDate() - 1)
    }
    
    const analytics = await db.collection('analytics')
      .find({ timestamp: { $gte: startDate } })
      .sort({ timestamp: -1 })
      .toArray()
    
    // Aggregate statistics
    const stats = {
      totalSessions: await db.collection('sessions').countDocuments({
        startTime: { $gte: startDate }
      }),
      totalAlerts: analytics.filter(e => e.eventType === 'drowsiness_alert').length,
      autopilotActivations: analytics.filter(e => e.eventType === 'autopilot_engaged').length,
      averageSessionTime: 0,
      safetyScore: 0
    }
    
    // Calculate average session time
    const sessions = await db.collection('sessions')
      .find({ 
        startTime: { $gte: startDate },
        endTime: { $exists: true }
      })
      .toArray()
    
    if (sessions.length > 0) {
      const totalTime = sessions.reduce((sum, session) => {
        return sum + (new Date(session.endTime) - new Date(session.startTime))
      }, 0)
      stats.averageSessionTime = Math.floor(totalTime / sessions.length / 1000) // in seconds
    }
    
    // Calculate safety score
    const totalEvents = analytics.length
    const dangerousEvents = analytics.filter(e => 
      ['drowsiness_alert', 'collision', 'harsh_braking'].includes(e.eventType)
    ).length
    
    stats.safetyScore = totalEvents > 0 ? 
      Math.max(0, 100 - (dangerousEvents / totalEvents * 100)) : 100
    
    return Response.json({
      success: true,
      analytics,
      stats,
      timeframe
    }, {
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type',
      }
    })
  } catch (error) {
    console.error('Analytics fetch error:', error)
    return Response.json({ 
      success: false, 
      error: 'Failed to fetch analytics' 
    }, { status: 500 })
  }
}

export async function OPTIONS(request) {
  return new Response(null, {
    status: 200,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    },
  })
}
