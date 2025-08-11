<%@ include file="header.jsp" %>
<%@ include file="footer.jsp" %>
<%@ page errorPage="error.jsp" %>
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <title>About Us - Grocery Service</title>
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.0/css/all.min.css">
    <style>
        body {
            margin: 0;
            padding: 0;
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            background: linear-gradient(120deg, #74ebd5, #acb6e5);
            color: #333;
            min-height: 100vh;
            display: flex;
            flex-direction: column;
        }

        .about-header {
            text-align: center;
            font-size: 36px;
            color: white;
            padding: 30px 20px 10px;
            text-shadow: 1px 1px 4px rgba(0, 0, 0, 0.5);
        }

        .about-header i {
            margin-left: 10px;
        }

        .about-content {
            background-color: white;
            max-width: 800px;
            margin: 20px auto;
            padding: 40px;
            border-radius: 12px;
            box-shadow: 0 4px 12px rgba(0, 0, 0, 0.2);
            font-size: 20px;
            line-height: 1.6;
        }

        .about-content b {
            color: #2c3e50;
        }

        .contact-info {
            margin-top: 20px;
            font-size: 18px;
        }

        .contact-info a {
            color: #3498db;
            text-decoration: none;
        }

        .contact-info a:hover {
            text-decoration: underline;
        }
    </style>
</head>
<body>

    <div class="about-header">
        About <i class="fa fa-address-book"></i>
    </div>

    <div class="about-content">
        <b>Naveen</b>
        <p>Hey everyone! 👋</p>
        <p>This is a grocery service website where we aim to provide convenient and reliable grocery solutions to our users.</p>
        <p>We make your grocery shopping easier, faster, and smarter.</p>

        <div class="contact-info">
            <p>📧 Contact us at: <a href="mailto:naveenm372003@gmail.com">naveenm372003@gmail.com</a></p>
            <p>📸 Instagram: <a href="https://instagram.com/soulaveen37" target="_blank">@soulaveen37</a></p>
        </div>
    </div>

</body>
</html>
