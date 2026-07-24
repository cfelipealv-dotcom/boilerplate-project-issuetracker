'use strict';

const issuesByProject = new Map();

function createIssueId() {
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function createTimestamp() {
  return new Date().toISOString();
}

function sanitizeIssue(issue) {
  return {
    _id: issue._id,
    issue_title: issue.issue_title || '',
    issue_text: issue.issue_text || '',
    created_by: issue.created_by || '',
    assigned_to: issue.assigned_to || '',
    status_text: issue.status_text || '',
    open: issue.open !== false,
    created_on: issue.created_on || '',
    updated_on: issue.updated_on || ''
  };
}

function getIssueId(req, body) {
  return body._id || body.id || body.issue_id || req.query._id || req.query.id || req.query.issue_id;
}

module.exports = function (app) {

  app.route('/api/issues/:project')

    .get(function (req, res) {
      const project = req.params.project;
      const projectIssues = issuesByProject.get(project) || [];
      const filters = req.query || {};

      const matchingIssues = projectIssues.filter((issue) => {
        return Object.keys(filters).every((key) => {
          if (key === 'open') {
            const expectedOpen = filters[key] === 'true' || filters[key] === true;
            return issue.open === expectedOpen;
          }

          return String(issue[key]) === String(filters[key]);
        });
      });

      res.json(matchingIssues.map(sanitizeIssue));
    })

    .post(function (req, res) {
      const project = req.params.project;
      const body = req.body || {};

      if (!body.issue_title || !body.issue_text || !body.created_by) {
        return res.json({ error: 'required field(s) missing' });
      }

      const now = createTimestamp();
      const issue = {
        _id: createIssueId(),
        issue_title: body.issue_title,
        issue_text: body.issue_text,
        created_by: body.created_by,
        assigned_to: body.assigned_to || '',
        status_text: body.status_text || '',
        open: true,
        created_on: now,
        updated_on: now,
        project
      };

      const projectIssues = issuesByProject.get(project) || [];
      projectIssues.push(issue);
      issuesByProject.set(project, projectIssues);

      res.json(sanitizeIssue(issue));
    })

    .put(function (req, res) {
      const project = req.params.project;
      const body = req.body || {};
      const _id = getIssueId(req, body);

      if (!_id) {
        return res.json({ error: 'missing _id' });
      }

      const allowedFields = ['issue_title', 'issue_text', 'created_by', 'assigned_to', 'status_text', 'open'];
      const fieldsToUpdate = {};

      allowedFields.forEach((field) => {
        if (body[field] !== undefined && body[field] !== '') {
          fieldsToUpdate[field] = body[field];
        }
      });

      if (Object.keys(fieldsToUpdate).length === 0) {
        return res.json({ error: 'no update field(s) sent', _id });
      }

      const projectIssues = issuesByProject.get(project) || [];
      const issue = projectIssues.find((item) => item._id === _id);

      if (!issue) {
        return res.json({ error: 'could not update', _id });
      }

      Object.keys(fieldsToUpdate).forEach((field) => {
        if (field === 'open') {
          issue[field] = fieldsToUpdate[field] === 'true' || fieldsToUpdate[field] === true;
        } else {
          issue[field] = fieldsToUpdate[field];
        }
      });

      issue.updated_on = createTimestamp();
      return res.json({ result: 'successfully updated', _id });
    })

    .delete(function (req, res) {
      const project = req.params.project;
      const body = req.body || {};
      const _id = getIssueId(req, body);

      if (!_id) {
        return res.json({ error: 'missing _id' });
      }

      const projectIssues = issuesByProject.get(project) || [];
      const issueIndex = projectIssues.findIndex((item) => item._id === _id);

      if (issueIndex === -1) {
        return res.json({ error: 'could not delete', _id });
      }

      projectIssues.splice(issueIndex, 1);
      issuesByProject.set(project, projectIssues);

      res.json({ _id, result: 'successfully deleted' });
    });

};
