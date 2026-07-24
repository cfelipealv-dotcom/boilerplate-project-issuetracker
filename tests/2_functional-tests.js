const chaiHttp = require('chai-http');
const chai = require('chai');
const assert = chai.assert;
const server = require('../server');

chai.use(chaiHttp);

suite('Functional Tests', function() {
  const projectName = 'functional-project';

  test('Create an issue with every field', function(done) {
    chai.request(server)
      .post(`/api/issues/${projectName}`)
      .send({
        issue_title: 'Bug title',
        issue_text: 'Detailed bug description',
        created_by: 'Test User',
        assigned_to: 'QA Team',
        status_text: 'In progress'
      })
      .end(function(err, res) {
        assert.equal(res.status, 200);
        assert.equal(res.body.issue_title, 'Bug title');
        assert.equal(res.body.issue_text, 'Detailed bug description');
        assert.equal(res.body.created_by, 'Test User');
        assert.equal(res.body.assigned_to, 'QA Team');
        assert.equal(res.body.status_text, 'In progress');
        assert.equal(res.body.open, true);
        assert.isString(res.body._id);
        assert.isString(res.body.created_on);
        assert.isString(res.body.updated_on);
        done();
      });
  });

  test('Create an issue with only required fields', function(done) {
    chai.request(server)
      .post(`/api/issues/${projectName}`)
      .send({
        issue_title: 'Required fields only',
        issue_text: 'Only the required issue text',
        created_by: 'Required User'
      })
      .end(function(err, res) {
        assert.equal(res.status, 200);
        assert.equal(res.body.issue_title, 'Required fields only');
        assert.equal(res.body.issue_text, 'Only the required issue text');
        assert.equal(res.body.created_by, 'Required User');
        assert.equal(res.body.assigned_to, '');
        assert.equal(res.body.status_text, '');
        assert.equal(res.body.open, true);
        assert.isString(res.body.created_on);
        assert.isString(res.body.updated_on);
        done();
      });
  });

  test('Create an issue with missing required fields', function(done) {
    chai.request(server)
      .post(`/api/issues/${projectName}`)
      .send({
        issue_title: 'Missing fields issue'
      })
      .end(function(err, res) {
        assert.equal(res.status, 200);
        assert.deepEqual(res.body, { error: 'required field(s) missing' });
        done();
      });
  });

  test('View issues on a project', function(done) {
    chai.request(server)
      .get(`/api/issues/${projectName}`)
      .end(function(err, res) {
        assert.equal(res.status, 200);
        assert.isArray(res.body);
        assert.isAtLeast(res.body.length, 1);
        done();
      });
  });

  test('View issues on a project with one filter', function(done) {
    chai.request(server)
      .get(`/api/issues/${projectName}`)
      .query({ created_by: 'Test User' })
      .end(function(err, res) {
        assert.equal(res.status, 200);
        assert.isArray(res.body);
        assert.isAtLeast(res.body.length, 1);
        assert.isTrue(res.body.every(issue => issue.created_by === 'Test User'));
        done();
      });
  });

  test('View issues on a project with multiple filters', function(done) {
    chai.request(server)
      .get(`/api/issues/${projectName}`)
      .query({ created_by: 'Test User', open: true })
      .end(function(err, res) {
        assert.equal(res.status, 200);
        assert.isArray(res.body);
        assert.isAtLeast(res.body.length, 1);
        assert.isTrue(res.body.every(issue => issue.created_by === 'Test User' && issue.open === true));
        done();
      });
  });

  test('Update one field on an issue', function(done) {
    chai.request(server)
      .post(`/api/issues/${projectName}`)
      .send({
        issue_title: 'To update',
        issue_text: 'Original text',
        created_by: 'Updater'
      })
      .end(function(err, postRes) {
        const issueId = postRes.body._id;
        chai.request(server)
          .put(`/api/issues/${projectName}`)
          .send({ _id: issueId, issue_text: 'Updated text' })
          .end(function(updateErr, updateRes) {
            assert.equal(updateRes.status, 200);
            assert.deepEqual(updateRes.body, { result: 'successfully updated', _id: issueId });
            done();
          });
      });
  });

  test('Update multiple fields on an issue', function(done) {
    chai.request(server)
      .post(`/api/issues/${projectName}`)
      .send({
        issue_title: 'To update many',
        issue_text: 'Original text',
        created_by: 'Updater'
      })
      .end(function(err, postRes) {
        const issueId = postRes.body._id;
        chai.request(server)
          .put(`/api/issues/${projectName}`)
          .send({ _id: issueId, issue_title: 'Updated title', status_text: 'Ready for review' })
          .end(function(updateErr, updateRes) {
            assert.equal(updateRes.status, 200);
            assert.deepEqual(updateRes.body, { result: 'successfully updated', _id: issueId });
            done();
          });
      });
  });

  test('Update an issue with missing _id', function(done) {
    chai.request(server)
      .put(`/api/issues/${projectName}`)
      .send({ issue_text: 'No id sent' })
      .end(function(err, res) {
        assert.equal(res.status, 200);
        assert.deepEqual(res.body, { error: 'missing _id' });
        done();
      });
  });

  test('Update an issue with no fields to update', function(done) {
    chai.request(server)
      .post(`/api/issues/${projectName}`)
      .send({
        issue_title: 'No updates',
        issue_text: 'No updates text',
        created_by: 'Updater'
      })
      .end(function(err, postRes) {
        const issueId = postRes.body._id;
        chai.request(server)
          .put(`/api/issues/${projectName}`)
          .send({ _id: issueId })
          .end(function(updateErr, updateRes) {
            assert.equal(updateRes.status, 200);
            assert.deepEqual(updateRes.body, { error: 'no update field(s) sent', _id: issueId });
            done();
          });
      });
  });

  test('Update an issue with an invalid _id', function(done) {
    chai.request(server)
      .put(`/api/issues/${projectName}`)
      .send({ _id: 'invalid-id', issue_text: 'Updated text' })
      .end(function(err, res) {
        assert.equal(res.status, 200);
        assert.deepEqual(res.body, { error: 'could not update', _id: 'invalid-id' });
        done();
      });
  });

  test('Delete an issue', function(done) {
    chai.request(server)
      .post(`/api/issues/${projectName}`)
      .send({
        issue_title: 'Delete me',
        issue_text: 'Delete me text',
        created_by: 'Deleter'
      })
      .end(function(err, postRes) {
        const issueId = postRes.body._id;
        chai.request(server)
          .delete(`/api/issues/${projectName}`)
          .send({ _id: issueId })
          .end(function(deleteErr, deleteRes) {
            assert.equal(deleteRes.status, 200);
            assert.equal(deleteRes.body._id, issueId);
            assert.equal(deleteRes.body.result, 'successfully deleted');
            done();
          });
      });
  });

  test('Delete an issue with an invalid _id', function(done) {
    chai.request(server)
      .delete(`/api/issues/${projectName}`)
      .send({ _id: 'invalid-id' })
      .end(function(err, res) {
        assert.equal(res.status, 200);
        assert.deepEqual(res.body, { error: 'could not delete', _id: 'invalid-id' });
        done();
      });
  });

  test('Delete an issue with missing _id', function(done) {
    chai.request(server)
      .delete(`/api/issues/${projectName}`)
      .send({})
      .end(function(err, res) {
        assert.equal(res.status, 200);
        assert.deepEqual(res.body, { error: 'missing _id' });
        done();
      });
  });
});
