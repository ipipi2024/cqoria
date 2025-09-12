import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession();
    
    if (!session?.user?.email) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const body = await req.json();
    const { 
      fileUrl, 
      title, 
      author, 
      totalPages, 
      fileSize, 
      fileName, 
      fullPath 
    } = body;

    // Validate required fields
    if (!fileUrl || !title || !author || !totalPages || !fileSize || !fileName || !fullPath) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    // Return the metadata (this endpoint now just validates and passes through data from client upload)
    return NextResponse.json({
      success: true,
      data: {
        fileUrl,
        publicId: fullPath,
        title,
        author,
        totalPages,
        fileSize,
      }
    });

  } catch (error) {
    console.error('Upload metadata processing error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}