import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import { QueryBranch } from '@/models/QueryBranch';
import dbConnect from '@/lib/db/mongoose';
import { BranchUpdateData } from '@/types/branch';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ branchId: string }> }
) {
  try {
    const resolvedParams = await params;
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await dbConnect();

    const branch = await QueryBranch.findOne({
      _id: resolvedParams.branchId,
      userId: session.user.id
    });

    if (!branch) {
      return NextResponse.json({ error: 'Branch not found' }, { status: 404 });
    }

    return NextResponse.json({ branch });
  } catch (error) {
    console.error('Error fetching branch:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ branchId: string }> }
) {
  try {
    const resolvedParams = await params;
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body: BranchUpdateData = await request.json();

    await dbConnect();

    const branch = await QueryBranch.findOne({
      _id: resolvedParams.branchId,
      userId: session.user.id
    });

    if (!branch) {
      return NextResponse.json({ error: 'Branch not found' }, { status: 404 });
    }

    // Update allowed fields
    if (body.title !== undefined) {
      branch.title = body.title;
    }
    if (body.status !== undefined) {
      branch.status = body.status;
    }

    await branch.save();

    return NextResponse.json({ branch });
  } catch (error) {
    console.error('Error updating branch:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ branchId: string }> }
) {
  try {
    const resolvedParams = await params;
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await dbConnect();

    const branch = await QueryBranch.findOne({
      _id: resolvedParams.branchId,
      userId: session.user.id
    });

    if (!branch) {
      return NextResponse.json({ error: 'Branch not found' }, { status: 404 });
    }

    // Delete branch and all its children recursively
    await deleteBranchAndChildren(resolvedParams.branchId, session.user.id);

    return NextResponse.json({ message: 'Branch deleted successfully' });
  } catch (error) {
    console.error('Error deleting branch:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

async function deleteBranchAndChildren(branchId: string, userId: string) {
  // Find all child branches
  const childBranches = await QueryBranch.find({
    parentBranchId: branchId,
    userId: userId
  });

  // Recursively delete children
  for (const child of childBranches) {
    await deleteBranchAndChildren(child._id.toString(), userId);
  }

  // Delete the branch itself
  await QueryBranch.findByIdAndDelete(branchId);
}