// ReportDocument.jsx
import React from 'react';
import { Document, Page, View, Text, StyleSheet } from '@react-pdf/renderer';

const styles = StyleSheet.create({
  page: { padding: 30, fontSize: 12 },
  section: { marginBottom: 15 },
  header: { fontSize: 18, marginBottom: 10, textAlign: 'center' },
  table: { display: 'table', width: 'auto', marginBottom: 20 },
  row:   { flexDirection: 'row' },
  cell:  { flex: 1, padding: 5, borderWidth: 1, borderColor: '#EEE' }
});

const ReportDocument = ({ type, data, filters, generatedAt }) => (
  <Document>
    <Page style={styles.page}>
      <Text style={styles.header}>
        {type === 'dashboard' ? 'Dashboard Report' :
         type === 'employee'   ? 'Employee Report'  : 'Project Report'}
      </Text>
      <Text style={styles.section}>Generated: {generatedAt.toLocaleString()}</Text>

      {/* Example: a simple table of JSON data */}
      <View style={styles.table}>
        {Array.isArray(data) && data.length > 0 && data.map((item, i) => (
          <View style={styles.row} key={i}>
            {Object.values(item).map((val, j) => (
              <Text style={styles.cell} key={j}>
                {String(val).slice(0, 20)}
              </Text>
            ))}
          </View>
        ))}
      </View>
    </Page>
  </Document>
);

export default ReportDocument;
