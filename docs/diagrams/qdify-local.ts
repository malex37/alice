// qdify as hosted locally with `docker compose up` (apps/qdify/compose.yaml).
import { Diagram, Edge } from 'diagrams-js';
import { Dynamodb } from 'diagrams-js/aws/database';
import { Client, Users } from 'diagrams-js/onprem/client';
import { Nodejs } from 'diagrams-js/programming/language';

const diagram = Diagram('qdify, hosted locally', { direction: 'LR' });

const browser = diagram.add(Users('Browser'));
const homeAssistant = diagram.add(Client('Home Assistant'));

const compose = diagram.cluster('docker compose (project qdify)');
const qdify = compose.add(Nodejs('qdify\nAPI + web UI'));
const ministack = compose.add(Dynamodb('MiniStack\nDynamoDB emulator'));

browser.to(Edge({ label: 'HTTP :8787' }), qdify);
homeAssistant.to(Edge({ label: 'REST, bearer token' }), qdify);
qdify.to(Edge({ label: 'DynamoDB API :4566' }), ministack);

export default diagram;
