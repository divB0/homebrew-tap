class Gitvaulty < Formula
  desc "Git-backed secret access control for teams and agents"
  homepage "https://github.com/divB0/gitvaulty"
  url "https://registry.npmjs.org/gitvaulty/-/gitvaulty-3.0.1.tgz"
  sha256 "b0e171d3d2b38ec29d0db472607457eac65eb2de0a545adca006ab2cbae9a350"
  license "MIT"

  depends_on "node"

  def install
    system "npm", "install", *std_npm_args
    bin.install_symlink libexec.glob("bin/*")
  end

  test do
    assert_match version.to_s, shell_output("#{bin}/gitvaulty --version")
    assert_match "Git-backed secrets for humans.", shell_output("#{bin}/gitvaulty --help")
  end
end
