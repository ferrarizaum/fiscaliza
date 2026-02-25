import {
  TextractClient,
  StartDocumentTextDetectionCommand,
  GetDocumentTextDetectionCommand,
} from '@aws-sdk/client-textract';
import type { Block } from '@aws-sdk/client-textract';

export interface ExtractedPage {
  pageNumber: number;
  text: string;
}

const textract = new TextractClient({});

const MAX_POLL_ATTEMPTS = 120;
const POLL_INTERVAL_MS = 2_000;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function extractTextFromPdf(
  s3Bucket: string,
  s3Key: string,
): Promise<ExtractedPage[]> {
  const startCommand = new StartDocumentTextDetectionCommand({
    DocumentLocation: {
      S3Object: {
        Bucket: s3Bucket,
        Name: s3Key,
      },
    },
  });

  const startResponse = await textract.send(startCommand);
  const jobId = startResponse.JobId;

  if (!jobId) {
    throw new Error('Textract did not return a JobId');
  }

  const blocks = await pollUntilComplete(jobId);
  return organizeByPage(blocks);
}

async function pollUntilComplete(jobId: string): Promise<Block[]> {
  const allBlocks: Block[] = [];

  for (let attempt = 0; attempt < MAX_POLL_ATTEMPTS; attempt++) {
    await sleep(POLL_INTERVAL_MS);

    let nextToken: string | undefined;

    do {
      const getCommand = new GetDocumentTextDetectionCommand({
        JobId: jobId,
        NextToken: nextToken,
      });

      const response = await textract.send(getCommand);

      if (response.JobStatus === 'FAILED') {
        throw new Error(
          `Textract job failed: ${response.StatusMessage ?? 'unknown reason'}`,
        );
      }

      if (response.Blocks) {
        allBlocks.push(...response.Blocks);
      }

      if (response.JobStatus === 'SUCCEEDED') {
        nextToken = response.NextToken;

        if (!nextToken) {
          return allBlocks;
        }

        continue;
      }

      // Still IN_PROGRESS — break inner loop, wait, and poll again
      nextToken = undefined;
    } while (nextToken);
  }

  throw new Error(
    `Textract job ${jobId} timed out after ${MAX_POLL_ATTEMPTS * POLL_INTERVAL_MS / 1_000}s`,
  );
}

function organizeByPage(blocks: Block[]): ExtractedPage[] {
  const pageMap = new Map<number, string[]>();

  for (const block of blocks) {
    if (block.BlockType !== 'LINE' || !block.Text) continue;

    const pageNumber = block.Page ?? 1;

    if (!pageMap.has(pageNumber)) {
      pageMap.set(pageNumber, []);
    }

    pageMap.get(pageNumber)!.push(block.Text);
  }

  return Array.from(pageMap.entries())
    .sort(([a], [b]) => a - b)
    .map(([pageNumber, lines]) => ({
      pageNumber,
      text: lines.join('\n'),
    }));
}
