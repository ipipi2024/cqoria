import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { uploadToFirebase } from '@/lib/firebase';
import { PDFDocument } from 'pdf-lib';

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession();
    
    if (!session?.user?.email) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const formData = await req.formData();
    const file = formData.get('file') as File;
    const title = formData.get('title') as string;
    const author = formData.get('author') as string;

    if (!file) {
      return NextResponse.json(
        { error: 'No file provided' },
        { status: 400 }
      );
    }

    if (file.type !== 'application/pdf') {
      return NextResponse.json(
        { error: 'Only PDF files are allowed' },
        { status: 400 }
      );
    }

    if (file.size > 100 * 1024 * 1024) { // 100MB limit (Firebase Storage has generous limits)
      return NextResponse.json(
        { error: 'File size must be less than 100MB' },
        { status: 400 }
      );
    }

    const fileBuffer = Buffer.from(await file.arrayBuffer());
    
    // Extract PDF metadata
    let totalPages = 0;
    let extractedTitle = title;
    let extractedAuthor = author;

    try {
      const pdfDoc = await PDFDocument.load(fileBuffer);
      totalPages = pdfDoc.getPageCount();

      // Try to extract metadata if title/author not provided
      const metadata = {
        title: pdfDoc.getTitle(),
        author: pdfDoc.getAuthor(),
      };

      if (!extractedTitle && metadata.title) {
        extractedTitle = metadata.title;
      }
      if (!extractedAuthor && metadata.author) {
        extractedAuthor = metadata.author;
      }
    } catch (error) {
      console.error('Error extracting PDF metadata:', error);
      return NextResponse.json(
        { error: 'Invalid PDF file' },
        { status: 400 }
      );
    }

    // Use provided title or filename as fallback
    if (!extractedTitle) {
      extractedTitle = file.name.replace(/\.pdf$/i, '');
    }
    if (!extractedAuthor) {
      extractedAuthor = 'Unknown Author';
    }

    // Generate unique filename
    const timestamp = Date.now();
    const sanitizedEmail = session.user.email?.replace('@', '_at_').replace(/[^a-zA-Z0-9_]/g, '_') || 'user';
    const fileName = `${sanitizedEmail}_${timestamp}_${file.name.replace(/[^a-zA-Z0-9._]/g, '_')}`;

    // Upload to Firebase Storage
    const uploadResult = await uploadToFirebase(fileBuffer, fileName, {
      folder: 'cqoria/pdfs',
      contentType: 'application/pdf',
    });

    // Return the upload result with metadata
    return NextResponse.json({
      success: true,
      data: {
        fileUrl: uploadResult.downloadURL,
        publicId: uploadResult.fullPath, // Use the full path as public ID for deletion
        title: extractedTitle,
        author: extractedAuthor,
        totalPages,
        fileSize: file.size,
      }
    });

  } catch (error) {
    console.error('Upload error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}