import { DynamoDBClient } from '@aws-sdk/client-dynamodb'
import {
  DynamoDBDocumentClient,
  GetCommand,
  TransactGetCommand,
  TransactWriteCommand,
} from '@aws-sdk/lib-dynamodb'
export function dynamo(TableName, config = {}) {
  const db = DynamoDBDocumentClient.from(new DynamoDBClient(config), {
    marshallOptions: { removeUndefinedValues: true },
  })
  return {
    async get(pk) {
      return (
        await db.send(
          new GetCommand({ TableName, Key: { pk }, ConsistentRead: true }),
        )
      ).Item
    },
    async read(keys) {
      const r = await db.send(
        new TransactGetCommand({
          TransactItems: keys.map((pk) => ({
            Get: { TableName, Key: { pk } },
          })),
        }),
      )
      return r.Responses.map((x) => x.Item)
    },
    async commit(items, v, n) {
      const TransactItems = items.map((Item, i) => ({
        Put: {
          TableName,
          Item,
          ...(i < n && v
            ? {
                ConditionExpression: '#v = :v',
                ExpressionAttributeNames: { '#v': 'v' },
                ExpressionAttributeValues: { ':v': v },
              }
            : { ConditionExpression: 'attribute_not_exists(pk)' }),
        },
      }))
      await db.send(new TransactWriteCommand({ TransactItems }))
    },
  }
}
